// Alignment of the piece audio with the timeline (D70, D73). The audio starts with the stacco: one
// 4/4 bar whose last (silent) quarter is the start position (timeline beat 0), so the audio time of
// a beat is the tempo-map time plus the first three quarters of the stacco plus a fine offset.
import { STACCO_QUARTERS } from './midi'
import { beatToSeconds, secondsToBeat, type TempoSource } from './tempo'

/** Timeline beats of the stacco before the start position (quarters 0–2 of the first bar). */
export const STACCO_LEAD_BEATS = STACCO_QUARTERS - 1

export interface AudioAligned extends TempoSource {
  audioOffsetMs?: number
}

function leadSeconds(piece: AudioAligned): number {
  return -beatToSeconds(piece, -STACCO_LEAD_BEATS) + (piece.audioOffsetMs ?? 0) / 1000
}

/** Position in the audio file (seconds) of a timeline beat. */
export function audioTimeOf(piece: AudioAligned, beat: number): number {
  return beatToSeconds(piece, beat) + leadSeconds(piece)
}

/** Timeline beat heard at a position of the audio file. */
export function beatOfAudioTime(piece: AudioAligned, seconds: number): number {
  return secondsToBeat(piece, seconds - leadSeconds(piece))
}
