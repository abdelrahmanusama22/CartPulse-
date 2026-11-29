package app

import (
	"context"
	"log/slog"
	"os"
	"os/signal"
	"syscall"
	"time"

	"vayro/backend/internal/dbgen"
	"vayro/backend/internal/platform/config"
	"vayro/backend/internal/platform/database"
	"vayro/backend/internal/platform/logging"
)

const defaultCleanupInterval = 15 * time.Minute

func MainWorker() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := RunWorker(ctx); err != nil {
		slog.Error("worker_stopped", "error", err)
		os.Exit(1)
	}
}

func RunWorker(ctx context.Context) error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	log := logging.New(os.Stdout, cfg.LogLevel)

	if cfg.DatabaseURL == "" {
		log.Warn("worker_database_not_configured", "mode", "idle")
		<-ctx.Done()
		log.Info("worker_stopped")
		return nil
	}

	pool, err := database.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer pool.Close()

	interval := defaultCleanupInterval
	if raw := os.Getenv("WORKER_CLEANUP_INTERVAL"); raw != "" {
		if d, err := time.ParseDuration(raw); err == nil && d > 0 {
			interval = d
		}
	}

	queries := dbgen.New(pool)
	log.Info("worker_started", "cleanup_interval", interval.String(), "environment", cfg.Environment)

	// Run an immediate maintenance pass on startup, then periodically.
	runMaintenancePass(ctx, log, queries)

	ticker := time.NewTicker(interval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			log.Info("worker_shutting_down")
			return nil
		case <-ticker.C:
			runMaintenancePass(ctx, log, queries)
		}
	}
}

func runMaintenancePass(ctx context.Context, log *slog.Logger, queries *dbgen.Queries) {
	runCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()

	start := time.Now()
	expiredSessions, err := queries.DeleteExpiredSessions(runCtx)
	if err != nil {
		log.Error("worker_cleanup_sessions_failed", "error", err)
		return
	}

	staleCarts, err := queries.DeleteStaleGuestCarts(runCtx)
	if err != nil {
		log.Error("worker_cleanup_carts_failed", "error", err)
		return
	}

	log.Info(
		"worker_cleanup_completed",
		"expired_sessions_deleted", expiredSessions,
		"stale_guest_carts_deleted", staleCarts,
		"duration_ms", time.Since(start).Milliseconds(),
	)
}
