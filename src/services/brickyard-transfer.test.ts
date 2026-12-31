import { describe, expect, it } from 'vitest';
import { createEmptyBrickyard } from '@/domain/defaults.js';
import { exportFileName, parseBrickyardImport, serializeBrickyard } from '@/services/brickyard-transfer.js';

describe('brickyard import', () => {
  it('round-trips an export for the same account', () => {
    const board = createEmptyBrickyard('kelters');
    const result = parseBrickyardImport(serializeBrickyard(board), 'kelters');
    expect(result).toEqual({ success: true, data: board });
    expect(exportFileName('kelters')).toBe('kelters.brickyard.json');
  });

  it('rejects files for another account and unknown properties', () => {
    const board = createEmptyBrickyard('other');
    expect(parseBrickyardImport(serializeBrickyard(board), 'kelters').success).toBe(false);
    const extra = JSON.stringify({ ...createEmptyBrickyard('kelters'), extra: 1 });
    expect(parseBrickyardImport(extra, 'kelters').success).toBe(false);
  });

  it('rejects text that is not JSON', () => {
    expect(parseBrickyardImport('{not json', 'kelters').success).toBe(false);
  });
});
