import { describe, expect, it } from 'vitest';
import { AccountNameSchema, BrickyardSchema } from '@/domain/schemas.js';
import { createEmptyBrickyard } from '@/domain/defaults.js';
import { validate } from '@/domain/validation.js';

describe('AccountNameSchema', () => {
  it('normalizes to lowercase and accepts valid names', () => {
    const result = validate(AccountNameSchema, '  Kelters_01 ');
    expect(result).toEqual({ success: true, data: 'kelters_01' });
  });

  it('rejects reserved names, short names, and invalid characters', () => {
    expect(validate(AccountNameSchema, 'Help').success).toBe(false);
    expect(validate(AccountNameSchema, 'ab').success).toBe(false);
    expect(validate(AccountNameSchema, 'has space').success).toBe(false);
  });
});

describe('BrickyardSchema', () => {
  it('rejects duplicate ids and unknown keys in persisted data', () => {
    const brickyard = createEmptyBrickyard('kelters');
    const stack = {
      id: 'same',
      title: 'One',
      titleColor: null,
      borderColor: null,
      backgroundColor: null,
      collapsed: false,
      bricks: [],
    };
    expect(validate(BrickyardSchema, { ...brickyard, stacks: [stack, { ...stack, title: 'Two' }] }).success).toBe(false);
    expect(validate(BrickyardSchema, { ...brickyard, unexpected: true }).success).toBe(false);
  });
});
