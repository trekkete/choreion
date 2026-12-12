export interface SystemInfo {
  name: string
  version: string
}

export async function fetchSystemInfo(signal?: AbortSignal): Promise<SystemInfo> {
  const response = await fetch('/api/system/info', { signal })
  if (!response.ok) {
    throw new Error(`GET /api/system/info failed: ${response.status}`)
  }
  return (await response.json()) as SystemInfo
}
