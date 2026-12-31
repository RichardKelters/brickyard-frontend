import { describe, expect, it } from 'vitest';
import { createEmptyBrickyard } from '@/domain/defaults.js';
import { addBrick, addStack, createBrick, createStack, moveBrick, moveStack, removeStack } from '@/domain/operations.js';
import { brickMoveTarget, stackMoveTarget } from '@/domain/navigation.js';
import type { Brick, Brickyard } from '@/domain/schemas.js';

const fields = { title: 'Stack', titleColor: null, borderColor: null, backgroundColor: null, collapsed: false };
const brickFields = { text: 'Link', hyperlink: null, textColor: null, borderColor: null, backgroundColor: null, private: false };

function brickOf(text: string): Brick {
  return createBrick({ ...brickFields, text });
}

function withStacks(ids: readonly string[]): Brickyard {
  return ids.reduce((board, id) => addStack(board, { ...createStack(fields), id }), createEmptyBrickyard('kelters'));
}

describe('stack operations', () => {
  it('moves a stack before a target and removes it without touching others', () => {
    const board = withStacks(['a', 'b', 'c']);
    const moved = moveStack(board, 'c', { before: 'a' });
    expect(moved.stacks.map((stack) => stack.id)).toEqual(['c', 'a', 'b']);
    expect(removeStack(moved, 'a').stacks.map((stack) => stack.id)).toEqual(['c', 'b']);
  });
});

describe('brick operations', () => {
  it('moves a brick into another stack at the requested position', () => {
    const first = brickOf('first');
    const second = brickOf('second');
    const board = addBrick(addBrick(withStacks(['s1', 's2']), 's1', first), 's2', second);
    const moved = moveBrick(board, first.id, 's2', { before: second.id });
    expect(moved.stacks[0]?.bricks).toEqual([]);
    expect(moved.stacks[1]?.bricks.map((brick) => brick.text)).toEqual(['first', 'second']);
  });
});

describe('keyboard move targets', () => {
  it('moves stacks left into the end of the adjacent column', () => {
    const flat = ['a', 'b', 'c'];
    const columns = [['a', 'b'], ['c']];
    expect(stackMoveTarget(flat, columns, 'c', 'left')).toEqual({ after: 'b' });
    expect(stackMoveTarget(flat, columns, 'a', 'left')).toBeNull();
    expect(stackMoveTarget(flat, columns, 'a', 'up')).toBeNull();
  });

  it('moves bricks to the end of the neighboring stack', () => {
    const stacks = [
      { ...createStack(fields), id: 's1', bricks: [{ ...brickOf('x'), id: 'x' }] },
      { ...createStack(fields), id: 's2', bricks: [] },
    ];
    expect(brickMoveTarget(stacks, 'x', 'right')).toEqual({ stackId: 's2', position: 'end' });
    expect(brickMoveTarget(stacks, 'x', 'left')).toBeNull();
  });
});
