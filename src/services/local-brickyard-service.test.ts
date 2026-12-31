import { describe, expect, it } from 'vitest';
import { createEmptyBrickyard } from '@/domain/defaults.js';
import { createLocalBrickyardService, storageKeyFor } from '@/services/local-brickyard-service.js';

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => { data.clear(); },
    getItem: (key: string) => data.get(key) ?? null,
    key: () => null,
    removeItem: (key: string) => { data.delete(key); },
    setItem: (key: string, value: string) => { data.set(key, value); },
  };
}

describe('createLocalBrickyardService', () => {
  it('resets malformed stored data to an empty brickyard', () => {
    const storage = memoryStorage({ [storageKeyFor('kelters')]: '{"version": 1, "stacks": "nope"}' });
    const result = createLocalBrickyardService(storage).load('kelters');
    expect(result.kind).toBe('reset');
    expect(result.brickyard).toEqual(createEmptyBrickyard('kelters'));
  });

  it('round-trips a saved brickyard through storage', () => {
    const storage = memoryStorage();
    const service = createLocalBrickyardService(storage);
    const board = createEmptyBrickyard('kelters');
    service.save('kelters', board);
    expect(service.load('kelters')).toEqual({ kind: 'loaded', brickyard: board });
  });

  it('keeps working in memory when storage throws', () => {
    const broken = memoryStorage();
    broken.getItem = () => {
      throw new Error('blocked');
    };
    broken.setItem = () => {
      throw new Error('quota');
    };
    const service = createLocalBrickyardService(broken);
    const board = createEmptyBrickyard('kelters');
    service.save('kelters', board);
    expect(service.load('kelters').brickyard).toEqual(board);
  });
});
