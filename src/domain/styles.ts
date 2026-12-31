import type { Brick, BrickyardConfig, Stack } from '@/domain/schemas.js';

export interface ResolvedStackStyle {
  readonly titleColor: string;
  readonly borderColor: string;
  readonly backgroundColor: string;
}

export interface ResolvedBrickStyle {
  readonly textColor: string;
  readonly borderColor: string;
  readonly backgroundColor: string;
}

/** `null` overrides inherit from the brickyard defaults. */
export function resolveStackStyle(config: BrickyardConfig, stack: Stack): ResolvedStackStyle {
  return {
    titleColor: stack.titleColor ?? config.defaultStackTitleColor,
    borderColor: stack.borderColor ?? config.defaultStackBorderColor,
    backgroundColor: stack.backgroundColor ?? config.defaultStackBackgroundColor,
  };
}

export function resolveBrickStyle(config: BrickyardConfig, brick: Brick): ResolvedBrickStyle {
  return {
    textColor: brick.textColor ?? config.defaultBrickTextColor,
    borderColor: brick.borderColor ?? config.defaultBrickBorderColor,
    backgroundColor: brick.backgroundColor ?? config.defaultBrickBackgroundColor,
  };
}
