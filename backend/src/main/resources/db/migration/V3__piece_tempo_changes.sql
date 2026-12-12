-- Tempo changes of a piece (D72): JSON array of {"beat": <timeline beat>, "bpm": <int>}, ascending.
-- The piece BPM applies from the start until the first change.
alter table pieces add column tempo_changes jsonb not null default '[]'::jsonb;
