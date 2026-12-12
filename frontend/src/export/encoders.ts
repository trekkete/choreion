// Encoding of the rendered frames: animated GIF (gifenc) or video (mediabunny over WebCodecs).
import { applyPalette, GIFEncoder, quantize } from 'gifenc'
import {
  BufferTarget,
  CanvasSource,
  getFirstEncodableVideoCodec,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  WebMOutputFormat,
  type VideoCodec,
} from 'mediabunny'
import type { FramePlan } from './plan'

export type ExportFormat = 'gif' | 'webm' | 'mp4'

export const FORMAT_INFO: Record<ExportFormat, { mime: string; extension: string }> = {
  gif: { mime: 'image/gif', extension: '.gif' },
  webm: { mime: 'video/webm', extension: '.webm' },
  mp4: { mime: 'video/mp4', extension: '.mp4' },
}

const VIDEO_CODECS: Record<'webm' | 'mp4', VideoCodec[]> = {
  webm: ['vp9', 'vp8'],
  mp4: ['avc', 'hevc', 'av1'],
}

/** Video codec the browser can encode for the format, or null (WebCodecs missing or no encoder). */
export async function videoCodecFor(
  format: 'webm' | 'mp4',
  width: number,
  height: number,
): Promise<VideoCodec | null> {
  if (typeof VideoEncoder === 'undefined') return null
  try {
    return await getFirstEncodableVideoCodec(VIDEO_CODECS[format], { width, height })
  } catch {
    return null
  }
}

/** Formats available in this browser for the given size (GIF always). */
export async function availableFormats(width: number, height: number): Promise<ExportFormat[]> {
  const formats: ExportFormat[] = []
  if (await videoCodecFor('mp4', width, height)) formats.push('mp4')
  if (await videoCodecFor('webm', width, height)) formats.push('webm')
  formats.push('gif')
  return formats
}

export interface EncodeJob {
  format: ExportFormat
  width: number
  height: number
  fps: number
  plan: FramePlan
  render: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    beat: number,
    frameSeconds: number,
  ) => void
  onProgress: (fraction: number) => void
  signal: AbortSignal
}

/** GIF delays are in hundredths of a second: round cumulatively so the total matches the music. */
export function gifDelaysMs(count: number, frameSeconds: number): number[] {
  const delays: number[] = []
  let emitted = 0
  for (let i = 0; i < count; i++) {
    const target = Math.round(((i + 1) * frameSeconds * 1000) / 10) * 10
    delays.push(Math.max(10, target - emitted))
    emitted += delays[i]
  }
  return delays
}

const yieldToUi = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

function abortError() {
  return new DOMException('Export cancelled', 'AbortError')
}

export async function encode(job: EncodeJob): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = job.width
  canvas.height = job.height
  const ctx = canvas.getContext('2d', { willReadFrequently: job.format === 'gif' })
  if (!ctx) throw new Error('Canvas 2D not available')
  return job.format === 'gif' ? encodeGif(job, ctx) : encodeVideo(job, canvas, ctx)
}

async function encodeGif(job: EncodeJob, ctx: CanvasRenderingContext2D): Promise<Blob> {
  const { width, height, plan } = job
  const gif = GIFEncoder()
  const delays = gifDelaysMs(plan.beats.length, plan.frameSeconds)
  let palette: number[][] | null = null
  for (let i = 0; i < plan.beats.length; i++) {
    if (job.signal.aborted) throw abortError()
    job.render(ctx, width, height, plan.beats[i], plan.frameSeconds)
    const { data } = ctx.getImageData(0, 0, width, height)
    // One palette for the whole animation: the colours do not change, only the positions.
    const first = palette === null
    if (first) palette = quantize(data, 128)
    const index = applyPalette(data, palette!)
    gif.writeFrame(index, width, height, {
      palette: first ? palette! : undefined,
      delay: delays[i],
      repeat: 0,
    })
    job.onProgress((i + 1) / plan.beats.length)
    if (i % 4 === 0) await yieldToUi()
  }
  gif.finish()
  return new Blob([gif.bytes() as BlobPart], { type: FORMAT_INFO.gif.mime })
}

async function encodeVideo(
  job: EncodeJob,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
): Promise<Blob> {
  const format = job.format as 'webm' | 'mp4'
  const codec = await videoCodecFor(format, job.width, job.height)
  if (!codec) throw new Error(`No ${format} encoder available in this browser`)
  const target = new BufferTarget()
  const output = new Output({
    format: format === 'webm' ? new WebMOutputFormat() : new Mp4OutputFormat(),
    target,
  })
  const source = new CanvasSource(canvas, { codec, quality: QUALITY_HIGH })
  output.addVideoTrack(source, { frameRate: job.fps })
  await output.start()
  try {
    const { beats, frameSeconds } = job.plan
    for (let i = 0; i < beats.length; i++) {
      if (job.signal.aborted) throw abortError()
      job.render(ctx, job.width, job.height, beats[i], frameSeconds)
      await source.add(i * frameSeconds, frameSeconds)
      job.onProgress((i + 1) / beats.length)
      if (i % 4 === 0) await yieldToUi()
    }
    await output.finalize()
  } catch (error) {
    await output.cancel().catch(() => undefined)
    throw error
  }
  if (!target.buffer) throw new Error('Video encoding produced no data')
  return new Blob([target.buffer], { type: FORMAT_INFO[format].mime })
}
