package identity

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"

	"vayro/backend/internal/dbgen"
)

type Repository interface {
	CreateUser(ctx context.Context, email, passwordHash, fullName string) (User, error)
	CreateGoogleUser(ctx context.Context, email, fullName, googleSub, avatarURL string) (User, error)
	GetUserByEmail(ctx context.Context, email string) (User, error)
	GetUserByGoogleSub(ctx context.Context, googleSub string) (User, error)
	LinkGoogleAccount(ctx context.Context, userID, googleSub, avatarURL string) (User, error)
	GetStaffMembershipByUserID(ctx context.Context, userID string) (StaffMembership, error)
	CreateSession(ctx context.Context, userID, tokenHash, scope, csrfToken string, meta SessionMetadata, expiresAt time.Time) (Session, error)
	GetActiveSessionWithUser(ctx context.Context, tokenHash, scope string) (Session, User, error)
	RevokeSession(ctx context.Context, tokenHash, scope string) error
}

type PostgresRepository struct {
	queries *dbgen.Queries
}

func NewRepository(queries *dbgen.Queries) Repository {
	return &PostgresRepository{queries: queries}
}

func (r *PostgresRepository) CreateUser(ctx context.Context, email, passwordHash, fullName string) (User, error) {
	row, err := r.queries.CreateUser(ctx, dbgen.CreateUserParams{
		Email:        email,
		PasswordHash: optionalText(passwordHash),
		FullName:     fullName,
	})
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return User{}, ErrEmailAlreadyTaken
		}
		return User{}, err
	}
	return mapUser(row), nil
}

func (r *PostgresRepository) CreateGoogleUser(ctx context.Context, email, fullName, googleSub, avatarURL string) (User, error) {
	row, err := r.queries.CreateGoogleUser(ctx, dbgen.CreateGoogleUserParams{
		Email:     email,
		FullName:  fullName,
		GoogleSub: optionalText(googleSub),
		AvatarUrl: optionalText(avatarURL),
	})
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return User{}, ErrEmailAlreadyTaken
		}
		return User{}, err
	}
	return mapUser(row), nil
}

func (r *PostgresRepository) GetUserByEmail(ctx context.Context, email string) (User, error) {
	row, err := r.queries.GetUserByEmail(ctx, email)
	if errors.Is(err, pgx.ErrNoRows) {
		return User{}, ErrInvalidCredentials
	}
	if err != nil {
		return User{}, err
	}
	return mapUser(row), nil
}

func (r *PostgresRepository) GetUserByGoogleSub(ctx context.Context, googleSub string) (User, error) {
	row, err := r.queries.GetUserByGoogleSub(ctx, optionalText(googleSub))
	if errors.Is(err, pgx.ErrNoRows) {
		return User{}, ErrUserNotFound
	}
	if err != nil {
		return User{}, err
	}
	return mapUser(row), nil
}

func (r *PostgresRepository) LinkGoogleAccount(ctx context.Context, userID, googleSub, avatarURL string) (User, error) {
	uid, err := parseUUID(userID)
	if err != nil {
		return User{}, err
	}
	row, err := r.queries.LinkGoogleAccount(ctx, dbgen.LinkGoogleAccountParams{
		ID:        uid,
		GoogleSub: optionalText(googleSub),
		AvatarUrl: avatarURL,
	})
	if err != nil {
		return User{}, err
	}
	return mapUser(row), nil
}

func (r *PostgresRepository) GetStaffMembershipByUserID(ctx context.Context, userID string) (StaffMembership, error) {
	uid, err := parseUUID(userID)
	if err != nil {
		return StaffMembership{}, ErrNotStaff
	}
	row, err := r.queries.GetStaffMembershipByUserID(ctx, uid)
	if errors.Is(err, pgx.ErrNoRows) {
		return StaffMembership{}, ErrNotStaff
	}
	if err != nil {
		return StaffMembership{}, err
	}
	perms := row.Permissions
	if perms == nil {
		perms = []string{}
	}
	return StaffMembership{
		UserID:      row.UserID.String(),
		Role:        row.Role,
		Permissions: perms,
		IsActive:    row.IsActive,
		CreatedAt:   row.CreatedAt.Time,
		UpdatedAt:   row.UpdatedAt.Time,
	}, nil
}

func (r *PostgresRepository) CreateSession(
	ctx context.Context,
	userID, tokenHash, scope, csrfToken string,
	meta SessionMetadata,
	expiresAt time.Time,
) (Session, error) {
	uid, err := parseUUID(userID)
	if err != nil {
		return Session{}, err
	}

	row, err := r.queries.CreateSession(ctx, dbgen.CreateSessionParams{
		UserID:    uid,
		TokenHash: tokenHash,
		Scope:     scope,
		CsrfToken: csrfToken,
		IpAddress: optionalText(meta.IPAddress),
		UserAgent: optionalText(meta.UserAgent),
		ExpiresAt: pgtype.Timestamptz{Time: expiresAt.UTC(), Valid: true},
	})
	if err != nil {
		return Session{}, err
	}
	return Session{
		ID:        row.ID.String(),
		UserID:    row.UserID.String(),
		TokenHash: row.TokenHash,
		Scope:     row.Scope,
		CSRFToken: row.CsrfToken,
		ExpiresAt: row.ExpiresAt.Time,
		CreatedAt: row.CreatedAt.Time,
	}, nil
}

func (r *PostgresRepository) GetActiveSessionWithUser(ctx context.Context, tokenHash, scope string) (Session, User, error) {
	row, err := r.queries.GetActiveSessionByTokenHash(ctx, dbgen.GetActiveSessionByTokenHashParams{
		TokenHash: tokenHash,
		Scope:     scope,
	})
	if errors.Is(err, pgx.ErrNoRows) {
		return Session{}, User{}, ErrUnauthorized
	}
	if err != nil {
		return Session{}, User{}, err
	}

	sess := Session{
		ID:        row.ID.String(),
		UserID:    row.UserID.String(),
		TokenHash: row.TokenHash,
		Scope:     row.Scope,
		CSRFToken: row.CsrfToken,
		ExpiresAt: row.ExpiresAt.Time,
		CreatedAt: row.CreatedAt.Time,
	}
	user := User{
		ID:           row.UserID.String(),
		Email:        row.Email,
		FullName:     row.FullName,
		Status:       row.UserStatus,
		AuthProvider: row.AuthProvider,
		AvatarURL:    textValue(row.AvatarUrl),
		CreatedAt:    row.UserCreatedAt.Time,
		UpdatedAt:    row.UserUpdatedAt.Time,
	}
	return sess, user, nil
}

func (r *PostgresRepository) RevokeSession(ctx context.Context, tokenHash, scope string) error {
	return r.queries.RevokeSessionByTokenHash(ctx, dbgen.RevokeSessionByTokenHashParams{
		TokenHash: tokenHash,
		Scope:     scope,
	})
}

func mapUser(row dbgen.User) User {
	return User{
		ID:           row.ID.String(),
		Email:        row.Email,
		PasswordHash: textValue(row.PasswordHash),
		FullName:     row.FullName,
		Status:       row.Status,
		AuthProvider: row.AuthProvider,
		GoogleSub:    textValue(row.GoogleSub),
		AvatarURL:    textValue(row.AvatarUrl),
		CreatedAt:    row.CreatedAt.Time,
		UpdatedAt:    row.UpdatedAt.Time,
	}
}

func textValue(t pgtype.Text) string {
	if !t.Valid {
		return ""
	}
	return t.String
}

func parseUUID(raw string) (pgtype.UUID, error) {
	var id pgtype.UUID
	if err := id.Scan(raw); err != nil {
		return pgtype.UUID{}, err
	}
	return id, nil
}

func optionalText(s string) pgtype.Text {
	if s == "" {
		return pgtype.Text{Valid: false}
	}
	return pgtype.Text{String: s, Valid: true}
}
