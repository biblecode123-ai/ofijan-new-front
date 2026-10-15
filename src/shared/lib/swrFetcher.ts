import useSWR, { SWRConfiguration } from 'swr';
import { fetchAPI } from './apiClient';

const defaultConfig: SWRConfiguration = {
  dedupingInterval: 60_000,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  errorRetryCount: 1,
};

export function useCachedFetch<T = any>(
  url: string | null,
  config?: SWRConfiguration
) {
  return useSWR<T>(url, (u: string) => fetchAPI<T>(u), {
    ...defaultConfig,
    ...config,
  });
}
