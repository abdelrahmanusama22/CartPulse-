// Command migrate applies SQL up-migrations (compatible with golang-migrate's
// schema_migrations table) and an optional seed SQL file using pgx.
package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

type migrationFile struct {
	version int64
	name    string
	path    string
}

func main() {
	dir := flag.String("dir", "db/migrations", "directory containing *.up.sql migration files")
	seedPath := flag.String("seed", "", "optional path to a SQL seed file to execute after migrations")
	skipMigrations := flag.Bool("skip-migrations", false, "skip applying migrations (useful when only running -seed)")
	waitTimeout := flag.Duration("wait", 30*time.Second, "max time to wait for PostgreSQL to accept connections")
	flag.Parse()

	dsn := strings.TrimSpace(os.Getenv("DATABASE_URL"))
	if dsn == "" {
		log.Fatal("DATABASE_URL environment variable is required")
	}

	ctx, cancel := context.WithTimeout(context.Background(), *waitTimeout+2*time.Minute)
	defer cancel()

	conn, err := connectWithRetry(ctx, dsn, *waitTimeout)
	if err != nil {
		log.Fatalf("connect to database: %v", err)
	}
	defer conn.Close(context.Background())

	if !*skipMigrations {
		if err := applyMigrations(ctx, conn, *dir); err != nil {
			log.Fatalf("apply migrations: %v", err)
		}
	}

	if *seedPath != "" {
		if err := applySeed(ctx, conn, *seedPath); err != nil {
			log.Fatalf("apply seed %s: %v", *seedPath, err)
		}
	}
}

func connectWithRetry(ctx context.Context, dsn string, maxWait time.Duration) (*pgx.Conn, error) {
	deadline := time.Now().Add(maxWait)
	var lastErr error

	for {
		attemptCtx, cancel := context.WithTimeout(ctx, 3*time.Second)
		conn, err := pgx.Connect(attemptCtx, dsn)
		if err == nil {
			err = conn.Ping(attemptCtx)
			if err == nil {
				cancel()
				return conn, nil
			}
			_ = conn.Close(attemptCtx)
		}
		cancel()
		lastErr = err

		if time.Now().After(deadline) || ctx.Err() != nil {
			return nil, fmt.Errorf("database did not become ready within %s: %w", maxWait, lastErr)
		}
		time.Sleep(1 * time.Second)
	}
}

func applyMigrations(ctx context.Context, conn *pgx.Conn, dir string) error {
	// Matches golang-migrate's PostgreSQL tracking table schema.
	const createTableSQL = `
CREATE TABLE IF NOT EXISTS schema_migrations (
	version BIGINT NOT NULL PRIMARY KEY,
	dirty BOOLEAN NOT NULL
);`
	if _, err := conn.Exec(ctx, createTableSQL); err != nil {
		return fmt.Errorf("ensure schema_migrations table: %w", err)
	}

	var currentVersion int64
	var dirty bool
	err := conn.QueryRow(ctx, `SELECT version, dirty FROM schema_migrations ORDER BY version DESC LIMIT 1`).Scan(&currentVersion, &dirty)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return fmt.Errorf("read current migration version: %w", err)
	}
	if dirty {
		return fmt.Errorf("database is in a dirty migration state at version %d; fix manually before continuing", currentVersion)
	}

	migrations, err := loadUpMigrations(dir)
	if err != nil {
		return err
	}

	applied := 0
	for _, m := range migrations {
		if m.version <= currentVersion {
			continue
		}

		sqlBytes, err := os.ReadFile(m.path)
		if err != nil {
			return fmt.Errorf("read %s: %w", m.name, err)
		}

		tx, err := conn.Begin(ctx)
		if err != nil {
			return fmt.Errorf("begin tx for %s: %w", m.name, err)
		}

		if _, err := tx.Exec(ctx, string(sqlBytes)); err != nil {
			_ = tx.Rollback(ctx)
			return fmt.Errorf("execute %s: %w", m.name, err)
		}

		if _, err := tx.Exec(ctx, `DELETE FROM schema_migrations`); err != nil {
			_ = tx.Rollback(ctx)
			return fmt.Errorf("clear schema_migrations for %s: %w", m.name, err)
		}
		if _, err := tx.Exec(ctx, `INSERT INTO schema_migrations (version, dirty) VALUES ($1, FALSE)`, m.version); err != nil {
			_ = tx.Rollback(ctx)
			return fmt.Errorf("record version %d: %w", m.version, err)
		}

		if err := tx.Commit(ctx); err != nil {
			return fmt.Errorf("commit %s: %w", m.name, err)
		}

		log.Printf("applied migration %06d (%s)", m.version, m.name)
		applied++
	}

	if applied == 0 {
		log.Printf("migrations up to date (version %d)", currentVersion)
	}
	return nil
}

func loadUpMigrations(dir string) ([]migrationFile, error) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return nil, fmt.Errorf("read migrations directory %s: %w", dir, err)
	}

	var migrations []migrationFile
	for _, entry := range entries {
		if entry.IsDir() || !strings.HasSuffix(entry.Name(), ".up.sql") {
			continue
		}
		parts := strings.SplitN(entry.Name(), "_", 2)
		if len(parts) < 2 {
			return nil, fmt.Errorf("invalid migration filename %q (expected NNNNNN_name.up.sql)", entry.Name())
		}
		version, err := strconv.ParseInt(parts[0], 10, 64)
		if err != nil {
			return nil, fmt.Errorf("invalid version prefix in %q: %w", entry.Name(), err)
		}
		migrations = append(migrations, migrationFile{
			version: version,
			name:    entry.Name(),
			path:    filepath.Join(dir, entry.Name()),
		})
	}

	sort.Slice(migrations, func(i, j int) bool {
		return migrations[i].version < migrations[j].version
	})
	return migrations, nil
}

func applySeed(ctx context.Context, conn *pgx.Conn, seedPath string) error {
	sqlBytes, err := os.ReadFile(seedPath)
	if err != nil {
		return fmt.Errorf("read seed file: %w", err)
	}
	if strings.TrimSpace(string(sqlBytes)) == "" {
		return nil
	}

	tx, err := conn.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin seed tx: %w", err)
	}
	if _, err := tx.Exec(ctx, string(sqlBytes)); err != nil {
		_ = tx.Rollback(ctx)
		return fmt.Errorf("execute seed SQL: %w", err)
	}
	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit seed tx: %w", err)
	}

	log.Printf("applied seed file %s", seedPath)
	return nil
}
