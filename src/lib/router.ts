import { useEffect, useState } from 'react';

export type RouteId = 'overview' | 'map' | 'diagnostics' | 'path' | 'studio' | 'practice' | 'lab' | 'analytics' | 'library' | 'settings';

export interface Route {
  page: RouteId;
  params: URLSearchParams;
}

const PAGES: RouteId[] = ['overview', 'map', 'diagnostics', 'path', 'studio', 'practice', 'lab', 'analytics', 'library', 'settings'];

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#\/?/, '');
  const [path, query = ''] = h.split('?');
  const page = (PAGES.includes(path as RouteId) ? path : 'overview') as RouteId;
  return { page, params: new URLSearchParams(query) };
}

export function href(page: RouteId, params?: Record<string, string | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params ?? {})) if (v !== undefined) q.set(k, v);
  const qs = q.toString();
  return `#/${page}${qs ? `?${qs}` : ''}`;
}

export function navigate(page: RouteId, params?: Record<string, string | undefined>) {
  window.location.hash = href(page, params);
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
