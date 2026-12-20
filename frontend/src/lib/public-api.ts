import 'server-only';
import { REVALIDATE, SERVER_API } from './config';
import type { ApiResponse, ContactSettings, Seo, SiteSettings } from '@/types';

/**
 * Server-side fetch for public pages. Responses are cached (ISR) and tagged so the backend
 * can purge them on save via /api/revalidate. Returns null when the API is unreachable or 404s,
 * so pages can render friendly empty states instead of crashing.
 */
export async function fetchApi<T>(path: string, tags: string[] = [], revalidate = REVALIDATE): Promise<ApiResponse<T> | null> {
  try {
    const res = await fetch(`${SERVER_API}${path}`, { next: { revalidate, tags: ['all', ...tags] } });
    if (!res.ok) return null;
    return (await res.json()) as ApiResponse<T>;
  } catch {
    return null;
  }
}

export async function fetchData<T>(path: string, tags: string[] = []): Promise<T | null> {
  return (await fetchApi<T>(path, tags))?.data ?? null;
}

export const getSite = () => fetchData<SiteSettings>('/settings/site', ['settings', 'announcements']);
export const getContact = () => fetchData<ContactSettings>('/settings/contact', ['contact']);
export const getSeo = (pageKey: string) => fetchData<Seo>(`/seo/${pageKey}`, ['seo']);
