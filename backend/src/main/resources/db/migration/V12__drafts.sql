-- Drafts (#108, D95): pieces and choreographies that only the owner and the editors see, until they
-- are published. published_at = when they were last published (null = before drafts existed).
alter table pieces add column draft boolean not null default false;
alter table pieces add column published_at timestamptz;
alter table choreographies add column draft boolean not null default false;
alter table choreographies add column published_at timestamptz;
