# Pieces, tempo and audio

A **piece** is a piece of music of the routine. Create it with **New piece** in the left column and
edit it with the pencil next to its name.

## Piece data

- **Name** and the **section** that plays: winds, percussion, or winds and percussion.
- **BPM**: beats per minute of the **fast step** (a slow step is two beats).
- **Length in slow steps**: from this and the BPM the app computes the **duration in seconds** and
  the **merit class** (E, D, C, B, A). You can also choose the class by hand.
- **Flag bearers take part in the choreography**: when off, flag bearers are not shown in this piece.

## Tempo changes

If the piece speeds up or slows down, add a **tempo change**: _from slow step X, Y BPM_. Duration,
class, playback, counter, audio and export all follow the changes.

## Importing from MuseScore (MIDI)

With **Import from MIDI (MuseScore)** you load the `.mid` file exported by MuseScore: the app reads
the BPM, the number of slow steps and the tempo changes. The **first bar** is taken as the
**stacco** and is not counted; slow step 1 is the first one after the stacco. The piece must be in
4/4: if it is not, a warning appears. Check the values, then save.

## Audio

After saving the piece you can **upload the audio** exported from MuseScore: mp3, ogg, wav, flac,
m4a, aac or webm, up to 20 MB. In playback the audio stays in sync with the steps, tempo changes
included.

If the audio is slightly early or late compared to the steps, fix it with the **audio offset** in
milliseconds: negative if it is early, positive if it is late. MP3 files usually have about 50 ms of
delay.

## Timeline

Above the field, the **piece timeline** shows the choreographies (numbered blocks) and the pauses
between them. Clicking a block selects that choreography.
