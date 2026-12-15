-- Invitation links (#93, Q36, D91): one link per athlete (or for an editor), single use, expiring,
-- revocable. Only the SHA-256 of the code is stored; the link is shown once when created.
create table invitations (
    id          uuid primary key,
    project_id  uuid        not null references projects (id) on delete cascade,
    code_hash   varchar(64) not null unique,
    role        varchar(16) not null check (role in ('EDITOR', 'ATHLETE')),
    athlete_id  uuid        references athletes (id) on delete cascade,
    created_by  uuid        references users (id) on delete set null,
    created_at  timestamptz not null,
    expires_at  timestamptz not null,
    used_at     timestamptz,
    used_by     uuid        references users (id) on delete set null,
    revoked_at  timestamptz,
    check (role = 'ATHLETE' or athlete_id is null)
);
create index invitations_project_idx on invitations (project_id);

-- How long a new link lasts (Configuration page).
alter table app_settings add column invite_days integer check (invite_days between 1 and 90);
