const VIEWPORT_MARGIN = 8;

export function menuPosition(
  anchor: Pick<DOMRect, 'top' | 'bottom' | 'right'>,
  menu: { readonly width: number; readonly height: number },
  viewport: { readonly width: number; readonly height: number },
): { left: number; top: number } {
  const maxLeft = Math.max(VIEWPORT_MARGIN, viewport.width - menu.width - VIEWPORT_MARGIN);
  const maxTop = Math.max(VIEWPORT_MARGIN, viewport.height - menu.height - VIEWPORT_MARGIN);
  const below = viewport.height - anchor.bottom - VIEWPORT_MARGIN;
  const above = anchor.top - VIEWPORT_MARGIN;
  const preferredTop = menu.height <= below || below >= above ? anchor.bottom : anchor.top - menu.height;
  return {
    left: Math.max(VIEWPORT_MARGIN, Math.min(anchor.right - menu.width, maxLeft)),
    top: Math.max(VIEWPORT_MARGIN, Math.min(preferredTop, maxTop)),
  };
}
