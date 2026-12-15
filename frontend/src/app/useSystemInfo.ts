import { useQuery } from '@tanstack/react-query'
import { systemApi } from '../api/endpoints'

/** Public information about the deployment (version, guide, registration), cached for the session. */
export function useSystemInfo() {
  return useQuery({
    queryKey: ['system-info'],
    queryFn: ({ signal }) => systemApi.info(signal),
    staleTime: Infinity,
  })
}
