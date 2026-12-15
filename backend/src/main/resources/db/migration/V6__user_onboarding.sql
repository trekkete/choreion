-- Introduction shown at the first access (#55): when the user saw (or skipped) it; null = not yet.
alter table users add column onboarding_seen_at timestamptz;
