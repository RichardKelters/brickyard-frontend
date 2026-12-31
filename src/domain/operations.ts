import { createId } from '@/domain/ids.js';
import type { RepositoryBrick } from '@/domain/repository.js';
import type { Brick, BrickyardConfig, Brickyard, Stack } from '@/domain/schemas.js';

/**
 * Where a moved or added item should be inserted. `before`/`after` reference
 * an item that stays in place; `end` appends to the target list.
 */
export type InsertPosition = { readonly before: string } | { readonly after: string } | 'end';

export type StackFields = Omit<Stack, 'id' | 'bricks'>;
export type BrickFields = Omit<Brick, 'id' | 'copyId'>;

interface Identified {
  readonly id: string;
}

function insertAt<T extends Identified>(
  items: readonly T[],
  item: T,
  position: InsertPosition,
): T[] {
  const remaining = items.filter((candidate) => candidate.id !== item.id);
  if (position === 'end') {
    return [...remaining, item];
  }
  const isBefore = 'before' in position;
  const targetId = isBefore ? position.before : position.after;
  const targetIndex = remaining.findIndex((candidate) => candidate.id === targetId);
  if (targetIndex === -1) {
    return [...remaining, item];
  }
  const insertionIndex = isBefore ? targetIndex : targetIndex + 1;
  return [...remaining.slice(0, insertionIndex), item, ...remaining.slice(insertionIndex)];
}

export function createStack(fields: StackFields): Stack {
  return { ...fields, id: createId(), bricks: [] };
}

export function createBrick(fields: BrickFields, copyId = ''): Brick {
  return { ...fields, id: createId(), copyId };
}

export function createBrickFromRepository(entry: RepositoryBrick): Brick {
  return createBrick(
    {
      text: entry.text,
      hyperlink: entry.hyperlink,
      textColor: null,
      borderColor: null,
      backgroundColor: null,
      private: false,
    },
    entry.id,
  );
}

export function findStack(brickyard: Brickyard, stackId: string): Stack | undefined {
  return brickyard.stacks.find((stack) => stack.id === stackId);
}

export function findBrick(
  brickyard: Brickyard,
  brickId: string,
): { readonly stack: Stack; readonly brick: Brick } | undefined {
  for (const stack of brickyard.stacks) {
    const brick = stack.bricks.find((candidate) => candidate.id === brickId);
    if (brick) {
      return { stack, brick };
    }
  }
  return undefined;
}

export function updateConfig(brickyard: Brickyard, config: BrickyardConfig): Brickyard {
  return { ...brickyard, config };
}

export function addStack(brickyard: Brickyard, stack: Stack): Brickyard {
  return { ...brickyard, stacks: [...brickyard.stacks, stack] };
}

export function replaceStack(brickyard: Brickyard, stack: Stack): Brickyard {
  return {
    ...brickyard,
    stacks: brickyard.stacks.map((existing) => (existing.id === stack.id ? stack : existing)),
  };
}

export function removeStack(brickyard: Brickyard, stackId: string): Brickyard {
  return { ...brickyard, stacks: brickyard.stacks.filter((stack) => stack.id !== stackId) };
}

export function moveStack(
  brickyard: Brickyard,
  stackId: string,
  position: InsertPosition,
): Brickyard {
  const stack = findStack(brickyard, stackId);
  if (!stack) {
    return brickyard;
  }
  return { ...brickyard, stacks: insertAt(brickyard.stacks, stack, position) };
}

export function setStackCollapsed(
  brickyard: Brickyard,
  stackId: string,
  collapsed: boolean,
): Brickyard {
  const stack = findStack(brickyard, stackId);
  if (!stack || stack.collapsed === collapsed) {
    return brickyard;
  }
  return replaceStack(brickyard, { ...stack, collapsed });
}

export function addBrick(
  brickyard: Brickyard,
  stackId: string,
  brick: Brick,
  position: InsertPosition = 'end',
): Brickyard {
  const stack = findStack(brickyard, stackId);
  if (!stack) {
    return brickyard;
  }
  return replaceStack(brickyard, { ...stack, bricks: insertAt(stack.bricks, brick, position) });
}

export function replaceBrick(brickyard: Brickyard, stackId: string, brick: Brick): Brickyard {
  const stack = findStack(brickyard, stackId);
  if (!stack) {
    return brickyard;
  }
  return replaceStack(brickyard, {
    ...stack,
    bricks: stack.bricks.map((existing) => (existing.id === brick.id ? brick : existing)),
  });
}

export function removeBrick(brickyard: Brickyard, brickId: string): Brickyard {
  const found = findBrick(brickyard, brickId);
  if (!found) {
    return brickyard;
  }
  return replaceStack(brickyard, {
    ...found.stack,
    bricks: found.stack.bricks.filter((brick) => brick.id !== brickId),
  });
}

/** Moves a brick into `targetStackId` at `position`; works within one stack too. */
export function moveBrick(
  brickyard: Brickyard,
  brickId: string,
  targetStackId: string,
  position: InsertPosition,
): Brickyard {
  const found = findBrick(brickyard, brickId);
  const target = findStack(brickyard, targetStackId);
  if (!found || !target) {
    return brickyard;
  }
  return {
    ...brickyard,
    stacks: brickyard.stacks.map((stack) => {
      if (stack.id === target.id) {
        return { ...stack, bricks: insertAt(stack.bricks, found.brick, position) };
      }
      if (stack.id === found.stack.id) {
        return { ...stack, bricks: stack.bricks.filter((brick) => brick.id !== brickId) };
      }
      return stack;
    }),
  };
}
