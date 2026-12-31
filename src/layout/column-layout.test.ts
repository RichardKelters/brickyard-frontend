import { describe, expect, it } from 'vitest';
import { planColumns, resolveSpacing } from '@/layout/column-layout.js';

const options = { availableHeight: 300, columnGap: 16, stackGap: 10 };

describe('planColumns', () => {
  it('starts a new column when the next stack does not fit', () => {
    const plan = planColumns(
      [
        { id: 'a', height: 150 },
        { id: 'b', height: 120 },
        { id: 'c', height: 100 },
      ],
      options,
    );
    expect(plan).toEqual([{ ids: ['a', 'b'] }, { ids: ['c'] }]);
  });

  it('clamps an oversized stack so it fills one column alone', () => {
    const plan = planColumns(
      [
        { id: 'tall', height: 900 },
        { id: 'small', height: 50 },
      ],
      options,
    );
    expect(plan).toEqual([{ ids: ['tall'] }, { ids: ['small'] }]);
  });
});

describe('resolveSpacing', () => {
  it('caps padding and column gap on compact layouts only', () => {
    expect(resolveSpacing({ padding: 24, columnGap: 24 }, true)).toEqual({ padding: 12, columnGap: 16 });
    expect(resolveSpacing({ padding: 24, columnGap: 24 }, false)).toEqual({ padding: 24, columnGap: 24 });
  });
});
