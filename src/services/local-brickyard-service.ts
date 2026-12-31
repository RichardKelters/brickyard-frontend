import { BrickyardSchema, type Brickyard } from '@/domain/schemas.js';
import { STORAGE_KEY_PREFIX } from '@/domain/constants.js';
import { createEmptyBrickyard } from '@/domain/defaults.js';
import { validate, type ValidationIssue } from '@/domain/validation.js';

export type LoadResult =
  | { readonly kind: 'loaded'; readonly brickyard: Brickyard }
  | { readonly kind: 'created'; readonly brickyard: Brickyard }
  | { readonly kind: 'reset'; readonly brickyard: Brickyard; readonly issues: readonly ValidationIssue[] };

export interface BrickyardService {
  load(accountName: string): LoadResult;
  save(accountName: string, brickyard: Brickyard): void;
}

export function storageKeyFor(accountName: string): string {
  return `${STORAGE_KEY_PREFIX}${accountName}`;
}

/**
 * Persists brickyards in a storage object (localStorage in the browser).
 * Malformed stored data is replaced with an empty brickyard. If storage
 * throws, the service falls back to in-memory state for the session.
 */
export function createLocalBrickyardService(storage: Storage | null): BrickyardService {
  const memory = new Map<string, Brickyard>();

  const readRaw = (key: string): string | null => {
    if (storage === null) {
      return null;
    }
    try {
      return storage.getItem(key);
    } catch {
      return null;
    }
  };

  return {
    load(accountName) {
      const key = storageKeyFor(accountName);
      const raw = readRaw(key);
      if (raw === null) {
        const fromMemory = memory.get(accountName);
        if (fromMemory) {
          return { kind: 'loaded', brickyard: fromMemory };
        }
        return { kind: 'created', brickyard: createEmptyBrickyard(accountName) };
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = undefined;
      }
      const result = validate(BrickyardSchema, parsed);
      if (result.success && result.data.config.accountName === accountName) {
        return { kind: 'loaded', brickyard: result.data };
      }
      const issues: readonly ValidationIssue[] = result.success
        ? [{ path: 'config.accountName', message: 'Stored account does not match the URL' }]
        : result.issues;
      return {
        kind: 'reset',
        brickyard: createEmptyBrickyard(accountName),
        issues,
      };
    },
    save(accountName, brickyard) {
      memory.set(accountName, brickyard);
      if (storage === null) {
        return;
      }
      try {
        storage.setItem(storageKeyFor(accountName), JSON.stringify(brickyard));
      } catch {
        // Storage is full or unavailable; the in-memory copy still applies.
      }
    },
  };
}
