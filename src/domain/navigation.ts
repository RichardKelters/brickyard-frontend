import type { InsertPosition } from '@/domain/operations.js';
import type { Stack } from '@/domain/schemas.js';

export type MoveDirection = 'up' | 'down' | 'left' | 'right';

/**
 * Keyboard target for moving a stack. Up/down swap with the neighbor in flat
 * order. Left/right append to the adjacent column, where the layout places it
 * at that column's bottom when it fits. Returns null when the move is not possible.
 */
export function stackMoveTarget(
  stackIds: readonly string[],
  columns: readonly (readonly string[])[],
  stackId: string,
  direction: MoveDirection,
): InsertPosition | null {
  const index = stackIds.indexOf(stackId);
  if (index === -1) {
    return null;
  }
  if (direction === 'up') {
    const previous = stackIds[index - 1];
    return previous === undefined ? null : { before: previous };
  }
  if (direction === 'down') {
    const next = stackIds[index + 1];
    return next === undefined ? null : { after: next };
  }
  const column = columns.findIndex((ids) => ids.includes(stackId));
  const targetColumn = columns[direction === 'left' ? column - 1 : column + 1];
  const last = targetColumn?.at(-1);
  return last === undefined ? null : { after: last };
}

/**
 * Keyboard target for moving a brick. Up/down reorder within the stack. Left
 * and right append to the previous or next stack.
 */
export function brickMoveTarget(
  stacks: readonly Stack[],
  brickId: string,
  direction: MoveDirection,
): { readonly stackId: string; readonly position: InsertPosition } | null {
  for (const [stackIndex, stack] of stacks.entries()) {
    const brickIndex = stack.bricks.findIndex((brick) => brick.id === brickId);
    if (brickIndex === -1) {
      continue;
    }
    if (direction === 'up' || direction === 'down') {
      const neighbor = stack.bricks[direction === 'up' ? brickIndex - 1 : brickIndex + 1];
      if (neighbor === undefined) {
        return null;
      }
      return {
        stackId: stack.id,
        position: direction === 'up' ? { before: neighbor.id } : { after: neighbor.id },
      };
    }
    const adjacent = stacks[direction === 'left' ? stackIndex - 1 : stackIndex + 1];
    return adjacent === undefined ? null : { stackId: adjacent.id, position: 'end' };
  }
  return null;
}
