-- Application configuration edited by the administrator (#51): one row, every value optional
-- (null = default from the environment variable or the built-in value).
create table app_settings (
    id                        smallint primary key check (id = 1),
    public_url                varchar(500),
    guide_url                 varchar(500),
    session_minutes           integer check (session_minutes between 15 and 43200),
    lock_ttl_seconds          integer check (lock_ttl_seconds between 30 and 3600),
    password_reset_minutes    integer check (password_reset_minutes between 10 and 10080),
    login_failures_per_email  integer check (login_failures_per_email between 3 and 100),
    login_failures_per_client integer check (login_failures_per_client between 5 and 1000),
    reset_requests_per_email  integer check (reset_requests_per_email between 1 and 20),
    audio_max_mb              integer check (audio_max_mb between 1 and 45),
    updated_at                timestamptz not null,
    updated_by                uuid references users (id) on delete set null
);
