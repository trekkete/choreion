-- Public registration (#94, D92): verified email, accepted terms, self-started trial.

-- Accounts created by an admin (all those existing now) count as verified.
alter table users add column email_verified_at timestamptz;
update users set email_verified_at = created_at;
-- Version of the terms of use and privacy notice accepted at registration (null = created by an admin).
alter table users add column terms_version varchar(40);
alter table users add column terms_accepted_at timestamptz;

create table email_verification_tokens (
    id         uuid primary key,
    user_id    uuid        not null references users (id) on delete cascade,
    token_hash varchar(64) not null unique,
    expires_at timestamptz not null,
    used_at    timestamptz
);

-- Licenses started by the user themselves (the trial).
alter table licenses drop constraint licenses_source_check;
alter table licenses add constraint licenses_source_check check (source in ('MANUAL', 'PAYMENT', 'SELF'));

-- Registration is off until the administrator opens it (Configuration page).
alter table app_settings add column registration_enabled boolean;
