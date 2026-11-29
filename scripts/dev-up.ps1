param(
    [switch]$SkipDocker,
    [switch]$NoSeed,
    [switch]$NoStart
)

$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
Push-Location $repoRoot

try {
    # 1. Ensure .env exists and load it into the current process environment.
    $envPath = Join-Path $repoRoot ".env"
    $envExamplePath = Join-Path $repoRoot ".env.example"
    if (-not (Test-Path $envPath)) {
        if (-not (Test-Path $envExamplePath)) {
            throw ".env and .env.example were not found in $repoRoot"
        }
        Copy-Item $envExamplePath $envPath
        Write-Host "[env] Created .env from .env.example" -ForegroundColor Cyan
    }

    Get-Content $envPath | ForEach-Object {
        $line = $_.Trim()
        if ($line -eq "" -or $line.StartsWith("#")) { return }
        $idx = $line.IndexOf("=")
        if ($idx -lt 1) { return }
        $key = $line.Substring(0, $idx).Trim()
        $val = $line.Substring($idx + 1).Trim()
        if (($val.StartsWith('"') -and $val.EndsWith('"')) -or ($val.StartsWith("'") -and $val.EndsWith("'"))) {
            $val = $val.Substring(1, $val.Length - 2)
        }
        [Environment]::SetEnvironmentVariable($key, $val, "Process")
    }
    Write-Host "[env] Loaded variables from .env" -ForegroundColor Cyan

    if (-not $env:DATABASE_URL) {
        throw "DATABASE_URL is not set in .env"
    }

    # 2. Ensure Go is available on PATH (fallback to standard Windows install path).
    $goCmd = Get-Command go -ErrorAction SilentlyContinue
    if (-not $goCmd -and (Test-Path "C:\Program Files\Go\bin\go.exe")) {
        $env:PATH = "C:\Program Files\Go\bin;$env:PATH"
        $goCmd = Get-Command go -ErrorAction SilentlyContinue
    }
    if (-not $goCmd) {
        throw "Go 1.25+ was not found on PATH or at C:\Program Files\Go\bin\go.exe."
    }

    # 3. Start PostgreSQL via Docker Compose, or verify local PostgreSQL is reachable.
    $pgHost = "127.0.0.1"
    $pgPort = if ($env:POSTGRES_PORT) { [int]$env:POSTGRES_PORT } else { 5432 }
    try {
        $uri = [Uri]$env:DATABASE_URL
        if ($uri.Host) { $pgHost = $uri.Host }
        if ($uri.Port -gt 0) { $pgPort = $uri.Port }
    } catch {
        # Keep defaults if URI parsing fails.
    }

    function Test-TcpPort {
        param([string]$TargetHost, [int]$TargetPort)
        $client = New-Object System.Net.Sockets.TcpClient
        try {
            $async = $client.BeginConnect($TargetHost, $TargetPort, $null, $null)
            if ($async.AsyncWaitHandle.WaitOne(1500, $false)) {
                $client.EndConnect($async)
                return $true
            }
            return $false
        } catch {
            return $false
        } finally {
            $client.Close()
        }
    }

    $startedViaDocker = $false
    if (-not $SkipDocker) {
        $dockerCmd = Get-Command docker -ErrorAction SilentlyContinue
        if ($dockerCmd) {
            $prevErrPref = $ErrorActionPreference
            $ErrorActionPreference = "Continue"
            & docker info 2>$null | Out-Null
            $dockerReady = ($LASTEXITCODE -eq 0)
            $ErrorActionPreference = $prevErrPref

            if ($dockerReady) {
                Write-Host "[db] Starting PostgreSQL container via docker compose..." -ForegroundColor Cyan
                & docker compose up -d postgres
                if ($LASTEXITCODE -ne 0) {
                    throw "docker compose up -d postgres failed with exit code $LASTEXITCODE"
                }
                $startedViaDocker = $true
            } else {
                Write-Host "[db] Docker CLI found, but Docker daemon is not running; checking local PostgreSQL..." -ForegroundColor Yellow
            }
        } else {
            Write-Host "[db] Docker CLI not found; checking local PostgreSQL..." -ForegroundColor Yellow
        }
    }

    if (-not $startedViaDocker) {
        if (Test-TcpPort -TargetHost $pgHost -TargetPort $pgPort) {
            Write-Host "[db] Using existing PostgreSQL instance at ${pgHost}:${pgPort}" -ForegroundColor Green
        } else {
            throw "PostgreSQL is not reachable at ${pgHost}:${pgPort} and Docker Compose could not start it. Start Docker Desktop or your local PostgreSQL service and retry."
        }
    }

    # 4. Apply SQL migrations (and optional seed).
    $seedFile = Join-Path $repoRoot "db\seed.sql"
    $useSeed = (-not $NoSeed) -and (Test-Path $seedFile)
    $migrateCmd = Get-Command migrate -ErrorAction SilentlyContinue

    if ($migrateCmd) {
        Write-Host "[migrate] Applying migrations using golang-migrate CLI..." -ForegroundColor Cyan
        & migrate -path db/migrations -database $env:DATABASE_URL up
        if ($LASTEXITCODE -ne 0) {
            throw "migrate up failed with exit code $LASTEXITCODE"
        }
        if ($useSeed) {
            Write-Host "[seed] Applying db/seed.sql via cmd/migrate..." -ForegroundColor Cyan
            & go run ./cmd/migrate -skip-migrations -seed db/seed.sql
            if ($LASTEXITCODE -ne 0) {
                throw "seed execution failed with exit code $LASTEXITCODE"
            }
        }
    } else {
        Write-Host "[migrate] Applying migrations via Go helper (cmd/migrate)..." -ForegroundColor Cyan
        $migrateArgs = @("run", "./cmd/migrate", "-dir", "db/migrations")
        if ($useSeed) {
            $migrateArgs += @("-seed", "db/seed.sql")
        }
        & go @migrateArgs
        if ($LASTEXITCODE -ne 0) {
            throw "cmd/migrate failed with exit code $LASTEXITCODE"
        }
    }

    # 5. Start the API server.
    if ($NoStart) {
        Write-Host "[done] Database is ready and migrated (-NoStart specified)." -ForegroundColor Green
        return
    }

    Write-Host "[api] Starting VAYRO API on $($env:HTTP_ADDR)..." -ForegroundColor Green
    Write-Host "[api] Try: http://localhost:$($env:HTTP_PORT)/health/ready" -ForegroundColor DarkGray
    Write-Host "[api] Try: http://localhost:$($env:HTTP_PORT)/api/v1/storefront/products" -ForegroundColor DarkGray
    & go run ./cmd/api
} finally {
    Pop-Location
}
