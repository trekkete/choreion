-- License limits (#92, D88/D90): the owner chooses which projects stay active when the plan allows
-- fewer than they own; a "parked" project is blocked (read-only for the owner, hidden from the others).
alter table projects add column parked boolean not null default false;
