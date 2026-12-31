import { describe, expect, it } from 'vitest';
import { parseRoute } from '@/app/route.js';

describe('parseRoute', () => {
  it('maps the documented routes', () => {
    expect(parseRoute('/')).toEqual({ kind: 'landing' });
    expect(parseRoute('/kelters/')).toEqual({ kind: 'brickyard', accountName: 'kelters' });
    expect(parseRoute('/brickyard/help/index.htm')).toEqual({ kind: 'documentation' });
  });

  it('shows not-found for reserved, invalid, and deep paths', () => {
    expect(parseRoute('/api')).toEqual({ kind: 'not-found' });
    expect(parseRoute('/Bad Name')).toEqual({ kind: 'not-found' });
    expect(parseRoute('/kelters/extra')).toEqual({ kind: 'not-found' });
  });
});
