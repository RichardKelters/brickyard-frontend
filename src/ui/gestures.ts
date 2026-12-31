export type SwipeDirection = 'left' | 'right' | null;

export const SWIPE_MIN_DISTANCE = 48;

/**
 * Classifies a touch gesture. A swipe must be mostly horizontal and travel at
 * least `minDistance` pixels; anything else is ignored.
 */
export function swipeDirection(dx: number, dy: number, minDistance = SWIPE_MIN_DISTANCE): SwipeDirection {
  if (Math.abs(dx) < minDistance || Math.abs(dx) <= Math.abs(dy)) {
    return null;
  }
  return dx < 0 ? 'left' : 'right';
}

/**
 * Converts a wheel event into a horizontal scroll amount. Vertical wheel motion
 * scrolls the canvas sideways only when it can scroll horizontally, and native
 * horizontal deltas (trackpads) pass through unchanged.
 */
export function wheelToHorizontal(deltaX: number, deltaY: number, canScrollHorizontally: boolean): number | null {
  if (Math.abs(deltaX) >= Math.abs(deltaY)) {
    return null;
  }
  return canScrollHorizontally ? deltaY : null;
}
