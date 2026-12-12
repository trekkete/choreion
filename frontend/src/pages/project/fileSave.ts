/**
 * Saves a blob like a desktop application would: with the File System Access API when available
 * (the user picks the location), otherwise as a regular download.
 */
export interface FileType {
  description: string
  accept: Record<string, string[]>
}

export const CHOREION_FILE: FileType = {
  description: 'Choreion',
  accept: { 'application/zip': ['.choreion'] },
}

export async function saveFile(
  blob: Blob,
  suggestedName: string,
  type: FileType = CHOREION_FILE,
): Promise<void> {
  const picker = (
    window as unknown as {
      showSaveFilePicker?: (options: unknown) => Promise<FileSystemFileHandle>
    }
  ).showSaveFilePicker
  if (picker) {
    try {
      const handle = await picker({
        suggestedName,
        types: [type],
      })
      const writable = await handle.createWritable()
      await writable.write(blob)
      await writable.close()
      return
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      // Fall back to a download on any other failure.
    }
  }
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = suggestedName
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
