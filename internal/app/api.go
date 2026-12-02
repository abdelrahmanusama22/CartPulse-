// Package app wires executable processes and shared platform dependencies.
package app

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"

	"github.com/gin-gonic/gin"

	"vayro/backend/internal/cart"
	"vayro/backend/internal/catalog"
	"vayro/backend/internal/checkout"
	"vayro/backend/internal/customers"
	"vayro/backend/internal/dbgen"
	"vayro/backend/internal/discounts"
	"vayro/backend/internal/identity"
	"vayro/backend/internal/inventory"
	"vayro/backend/internal/ledger"
	"vayro/backend/internal/orders"
	"vayro/backend/internal/platform/config"
	"vayro/backend/internal/platform/database"
	httpserver "vayro/backend/internal/platform/http"
	"vayro/backend/internal/platform/logging"
	"vayro/backend/internal/reporting"
	"vayro/backend/internal/store"
)

func MainAPI() {
	ctx, stop := signal.NotifyContext(
		context.Background(),
		os.Interrupt,
		syscall.SIGTERM,
	)

	defer stop()

	if err := RunAPI(ctx); err != nil {
		slog.Error("api_stopped", "error", err)
		os.Exit(1)
	}
}

func RunAPI(ctx context.Context) error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}

	log := logging.New(os.Stdout, cfg.LogLevel)
	gin.SetMode(gin.ReleaseMode)

	var check httpserver.ReadinessCheck
	var catalogHandler *catalog.Handler
	var inventoryHandler *inventory.Handler
	var cartHandler *cart.Handler
	var checkoutHandler *checkout.Handler
	var ordersHandler *orders.Handler
	var discountsHandler *discounts.Handler
	var customersHandler *customers.Handler
	var reportingHandler *reporting.Handler
	var storeHandler *store.Handler
	var ledgerHandler *ledger.Handler
	var identityService *identity.Service
	var identityHandler *identity.Handler

	if cfg.DatabaseURL != "" {
		pool, err := database.Open(ctx, cfg.DatabaseURL)
		if err != nil {
			return err
		}

		defer pool.Close()

		check = pool.Ping

		queries := dbgen.New(pool)
		secureCookies := cfg.Environment == "production"

		// Initialize Identity Module
		identityRepository := identity.NewRepository(queries)
		identityService = identity.NewService(identityRepository)
		identityHandler = identity.NewHandler(identityService, secureCookies).WithGoogleOAuth(identity.GoogleOAuthConfig{
			ClientID:     cfg.GoogleClientID,
			ClientSecret: cfg.GoogleClientSecret,
			RedirectURL:  cfg.GoogleRedirectURL,
			FrontendURL:  cfg.FrontendURL,
		})

		// Initialize Catalog Module
		catalogRepository := catalog.NewRepository(pool, queries)
		catalogService := catalog.NewService(catalogRepository)
		catalogHandler = catalog.NewHandler(catalogService)

		// Initialize Inventory Module
		inventoryRepository := inventory.NewRepository(pool, queries)
		inventoryService := inventory.NewService(inventoryRepository)
		inventoryHandler = inventory.NewHandler(inventoryService)

		// Initialize Cart Module
		cartRepository := cart.NewRepository(pool, queries)
		cartService := cart.NewService(cartRepository)
		cartHandler = cart.NewHandler(cartService, identityService, secureCookies)

		// Wire eager guest-to-customer cart merge into auth handlers (login, register, Google OAuth)
		identityHandler.WithCartMerger(cartService)

		// Initialize Tamper-Evident Order Ledger Module
		ledgerRepository := ledger.NewRepository(pool)
		ledgerService := ledger.NewService(ledgerRepository, cfg.LedgerSigningSecret)
		ledgerHandler = ledger.NewHandler(ledgerService)

		if sealed, backfillErr := ledgerService.BackfillUnrecordedOrders(ctx); backfillErr != nil {
			log.Warn("ledger_backfill_skipped", "error", backfillErr)
		} else if sealed > 0 {
			log.Info("ledger_backfill_completed", "sealed_blocks", sealed)
		}

		// Initialize Checkout Module (atomically seals every new order into the ledger)
		checkoutRepository := checkout.NewRepository(pool, queries, ledgerService)
		checkoutService := checkout.NewService(checkoutRepository)
		checkoutHandler = checkout.NewHandler(checkoutService, identityService)

		// Initialize Orders Module
		ordersRepository := orders.NewRepository(pool, queries)
		ordersService := orders.NewService(ordersRepository)
		ordersHandler = orders.NewHandler(ordersService)

		// Initialize Discounts Module
		discountsRepository := discounts.NewRepository(queries)
		discountsService := discounts.NewService(discountsRepository)
		discountsHandler = discounts.NewHandler(discountsService)

		// Initialize Customers Module
		customersRepository := customers.NewRepository(queries)
		customersService := customers.NewService(customersRepository)
		customersHandler = customers.NewHandler(customersService)

		// Initialize Reporting Module
		reportingRepository := reporting.NewRepository(queries)
		reportingService := reporting.NewService(reportingRepository)
		reportingHandler = reporting.NewHandler(reportingService)

		// Initialize Store Settings Module
		storeRepository := store.NewRepository(queries)
		storeService := store.NewService(storeRepository)
		storeHandler = store.NewHandler(storeService)
	} else {
		log.Warn(
			"database_not_configured",
			"readiness",
			"unavailable",
		)
	}

	// Initialize Router
	router := httpserver.NewRouter(log, check)

	// Register Module Routes
	if identityHandler != nil && identityService != nil {
		identity.RegisterRoutes(router, identityHandler, identityService)
	}
	if catalogHandler != nil {
		catalog.RegisterRoutes(router, catalogHandler, identityService)
	}
	if inventoryHandler != nil && identityService != nil {
		inventory.RegisterRoutes(router, inventoryHandler, identityService)
	}
	if cartHandler != nil {
		cart.RegisterRoutes(router, cartHandler, identityService)
	}
	if checkoutHandler != nil {
		checkout.RegisterRoutes(router, checkoutHandler)
	}
	if ordersHandler != nil {
		orders.RegisterRoutes(router, ordersHandler, identityService)
	}
	if discountsHandler != nil {
		discounts.RegisterRoutes(router, discountsHandler, identityService)
	}
	if customersHandler != nil {
		customers.RegisterRoutes(router, customersHandler, identityService)
	}
	if reportingHandler != nil {
		reporting.RegisterRoutes(router, reportingHandler, identityService)
	}
	if storeHandler != nil {
		store.RegisterRoutes(router, storeHandler, identityService)
	}
	if ledgerHandler != nil && identityService != nil {
		ledger.RegisterRoutes(router, ledgerHandler, identityService)
	}

	server := &http.Server{
		Addr:              cfg.HTTPAddr,
		Handler:           router,
		ReadHeaderTimeout: cfg.ReadTimeout,
		ReadTimeout:       cfg.ReadTimeout,
		WriteTimeout:      cfg.WriteTimeout,
		IdleTimeout:       cfg.IdleTimeout,
	}

	result := make(chan error, 1)

	go func() {
		result <- server.ListenAndServe()
	}()

	log.Info(
		"api_starting",
		"address", cfg.HTTPAddr,
		"environment", cfg.Environment,
	)

	select {
	case err := <-result:
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}
		return err

	case <-ctx.Done():
		log.Info("api_shutting_down")

		shutdownCtx, cancel := context.WithTimeout(
			context.Background(),
			cfg.ShutdownTimeout,
		)

		defer cancel()

		if err := server.Shutdown(shutdownCtx); err != nil {
			_ = server.Close()
			return err
		}

		return nil
	}
}
