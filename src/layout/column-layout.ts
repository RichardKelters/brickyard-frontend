export interface LayoutItem {
  readonly id: string;
  /** Measured or estimated height in pixels. */
  readonly height: number;
}

export interface LayoutOptions {
  readonly availableHeight: number;
  readonly columnGap: number;
  readonly stackGap: number;
}

export interface ColumnPlan {
  readonly ids: readonly string[];
}

/**
 * Packs items into columns in reading order. Each item goes into the current
 * column while it fits; otherwise a new column starts. Items taller than the
 * available height are clamped so they fill a column on their own.
 */
export function planColumns(
  items: readonly LayoutItem[],
  options: LayoutOptions,
): ColumnPlan[] {
  const columns: ColumnPlan[] = [];
  let currentIds: string[] = [];
  let currentHeight = 0;

  for (const item of items) {
    const height = Math.min(Math.max(item.height, 0), options.availableHeight);
    const gap = currentIds.length === 0 ? 0 : options.stackGap;
    const fits = currentHeight + gap + height <= options.availableHeight;

    if (currentIds.length > 0 && !fits) {
      columns.push({ ids: currentIds });
      currentIds = [];
      currentHeight = 0;
    }

    currentHeight += currentIds.length === 0 ? height : options.stackGap + height;
    currentIds.push(item.id);
  }

  if (currentIds.length > 0) {
    columns.push({ ids: currentIds });
  }
  return columns;
}

/** Mobile layouts cap padding and gaps so content keeps more width. */
export function resolveSpacing(
  spacing: { readonly padding: number; readonly columnGap: number },
  compact: boolean,
): { readonly padding: number; readonly columnGap: number } {
  if (!compact) {
    return spacing;
  }
  return {
    padding: Math.min(spacing.padding, 12),
    columnGap: Math.min(spacing.columnGap, 16),
  };
}
