import { DOCUMENTATION_PATH } from '@/domain/constants.js';
import { AccountNameSchema } from '@/domain/schemas.js';

export type Route =
  | { readonly kind: 'landing' }
  | { readonly kind: 'documentation' }
  | { readonly kind: 'brickyard'; readonly accountName: string }
  | { readonly kind: 'not-found' };

/** Maps a pathname to a route. Trailing slashes are ignored. */
export function parseRoute(pathname: string): Route {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/') {
    return { kind: 'landing' };
  }
  if (normalized === DOCUMENTATION_PATH) {
    return { kind: 'documentation' };
  }
  const segments = normalized.split('/').filter((segment) => segment !== '');
  if (segments.length !== 1) {
    return { kind: 'not-found' };
  }
  const parsed = AccountNameSchema.safeParse(segments[0]);
  if (!parsed.success) {
    return { kind: 'not-found' };
  }
  return { kind: 'brickyard', accountName: parsed.data };
}
