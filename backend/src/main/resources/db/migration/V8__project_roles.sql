-- Project ownership and roles per project (#91, licenses phase 2, D77/D89).
-- Global roles become ADMIN (platform) and USER; what a user may do on a project depends on being
-- its owner or one of its members (EDITOR / ATHLETE).

-- 1. Owner of each project: the existing projects go to the first admin.
alter table projects add column owner_id uuid references users (id);
update projects set owner_id = (select id from users where role = 'ADMIN' order by enabled desc, created_at limit 1);
alter table projects alter column owner_id set not null;
create index projects_owner_idx on projects (owner_id);

-- 2. Role of each member: former global EDITORs (and admins assigned by hand) edit, the others watch.
alter table project_members add column role varchar(16) not null default 'ATHLETE'
    check (role in ('EDITOR', 'ATHLETE'));
update project_members m set role = 'EDITOR' from users u where u.id = m.user_id and u.role in ('EDITOR', 'ADMIN');
-- The owner is not a member of their own project.
delete from project_members m using projects p where p.id = m.project_id and p.owner_id = m.user_id;
alter table project_members alter column role drop default;

-- 3. No more global EDITOR.
update users set role = 'USER' where role = 'EDITOR';
alter table users drop constraint users_role_check;
alter table users add constraint users_role_check check (role in ('ADMIN', 'USER'));

-- 4. The admins keep creating projects: a perpetual Gold license each (Q35).
insert into licenses (id, user_id, plan, source, starts_at, auto_renew, note, created_at, updated_at)
select gen_random_uuid(), id, 'GOLD', 'MANUAL', now(), false, 'Licenza perpetua dell''amministratore (migrazione)',
       now(), now()
from users where role = 'ADMIN';

-- 5. Admin access to projects of others (D89): asked to the owner, valid for a limited time once
--    approved, revocable; every step and every opening is logged.
create table project_access_requests (
    id           uuid primary key,
    project_id   uuid         not null references projects (id) on delete cascade,
    admin_id     uuid         not null references users (id) on delete cascade,
    reason       varchar(500) not null,
    status       varchar(16)  not null check (status in ('PENDING', 'APPROVED', 'DENIED', 'REVOKED', 'WITHDRAWN')),
    requested_at timestamptz  not null,
    decided_at   timestamptz,
    expires_at   timestamptz,
    check (status <> 'APPROVED' or expires_at is not null)
);
create index project_access_requests_project_idx on project_access_requests (project_id);

create table project_access_log (
    id         uuid primary key,
    request_id uuid        not null references project_access_requests (id) on delete cascade,
    project_id uuid        not null references projects (id) on delete cascade,
    user_id    uuid        references users (id) on delete set null,
    action     varchar(16) not null check (action in ('REQUESTED', 'APPROVED', 'DENIED', 'REVOKED', 'WITHDRAWN', 'OPENED')),
    at         timestamptz not null
);
create index project_access_log_project_idx on project_access_log (project_id, at);

-- How long an approved admin access lasts (Configuration page).
alter table app_settings add column admin_access_days integer check (admin_access_days between 1 and 90);
