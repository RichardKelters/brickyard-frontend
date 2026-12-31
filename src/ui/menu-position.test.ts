import { describe, expect, it } from 'vitest';
import { menuPosition } from '@/ui/menu-position.js';

describe('menuPosition', () => {
  const viewport = { width: 400, height: 600 };
  const menu = { width: 200, height: 300 };

  it('places a menu below its anchor when there is room', () => {
    expect(menuPosition({ top: 50, bottom: 86, right: 350 }, menu, viewport))
      .toEqual({ left: 150, top: 86 });
  });

  it('places a menu above an anchor near the bottom and clamps it horizontally', () => {
    expect(menuPosition({ top: 550, bottom: 586, right: 100 }, menu, viewport))
      .toEqual({ left: 8, top: 250 });
    expect(menuPosition({ top: 550, bottom: 586, right: 500 }, menu, viewport))
      .toEqual({ left: 192, top: 250 });
  });

  it('clamps a tall menu within the viewport when neither side has room', () => {
    expect(menuPosition({ top: 290, bottom: 326, right: 300 }, { width: 200, height: 584 }, viewport))
      .toEqual({ left: 100, top: 8 });
  });
});
