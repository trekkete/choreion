-- Audio of a piece (D73). Fine offset of the audio against the tempo map, in milliseconds.
alter table pieces add column audio_offset_ms integer not null default 0
    check (audio_offset_ms between -10000 and 10000);

-- The audio file itself, kept apart so that reading pieces never loads it.
create table piece_audio (
    piece_id    uuid primary key references pieces (id) on delete cascade,
    file_name   varchar(255) not null,
    mime        varchar(100) not null,
    size_bytes  integer      not null,
    content     bytea        not null,
    uploaded_at timestamptz  not null
);
