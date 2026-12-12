-- Pieces are defined by their number of slow steps and BPM; the duration in seconds is derived
-- (duration = slow steps × 120 / BPM, a slow step lasting two beats). Decision D69.

alter table pieces add column length_steps integer;

update pieces
set length_steps = greatest(1, round(duration_seconds * bpm / 120))::integer;

alter table pieces
    alter column length_steps set not null,
    add constraint pieces_length_steps_check check (length_steps between 1 and 10000);

alter table pieces drop column duration_seconds;

-- Named versions store the project document as JSON: convert their pieces the same way.
update project_snapshots
set document = jsonb_set(document, '{pieces}', (
    select coalesce(jsonb_agg(
               (p - 'durationSeconds')
               || jsonb_build_object('lengthSteps',
                      greatest(1, round((p ->> 'durationSeconds')::numeric * (p ->> 'bpm')::numeric / 120))::integer)
               order by ord), '[]'::jsonb)
    from jsonb_array_elements(document -> 'pieces') with ordinality as t(p, ord)))
where jsonb_typeof(document -> 'pieces') = 'array';
