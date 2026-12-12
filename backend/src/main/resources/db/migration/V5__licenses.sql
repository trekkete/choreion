-- Licenses (#42, D76, provisional): who may own projects and how many. Not enforced yet.
-- plan: TRIAL (works as SILVER, Q32), SILVER (max N projects), GOLD (unlimited).
-- source: MANUAL (assigned by an admin) or PAYMENT (from the payment provider, later).
create table licenses (
    id            uuid primary key,
    user_id       uuid         not null references users (id) on delete cascade,
    plan          varchar(20)  not null check (plan in ('TRIAL', 'SILVER', 'GOLD')),
    source        varchar(20)  not null check (source in ('MANUAL', 'PAYMENT')),
    -- null = default of the plan (SILVER/TRIAL: configured N, GOLD: unlimited)
    max_projects  integer      check (max_projects is null or max_projects >= 0),
    starts_at     timestamptz  not null,
    -- null = no expiry
    ends_at       timestamptz,
    auto_renew    boolean      not null default false,
    revoked_at    timestamptz,
    note          varchar(500),
    -- subscription id at the payment provider
    external_ref  varchar(255),
    created_by    uuid         references users (id) on delete set null,
    created_at    timestamptz  not null,
    updated_at    timestamptz  not null,
    check (ends_at is null or ends_at > starts_at)
);

create index licenses_user_idx on licenses (user_id);
