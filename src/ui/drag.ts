export type Placement = 'before' | 'after' | 'inside';

export interface DropResolution {
  /** Element whose edge or body shows the drop indicator. */
  readonly target: HTMLElement;
  readonly placement: Placement;
  /** Applies the move. Called only after a confirmed pointer release. */
  readonly commit: () => void;
}

export interface DragOptions {
  /** Finds the drop target under the pointer for this drag. */
  readonly resolve: (x: number, y: number) => DropResolution | null;
  readonly label: string;
}

const DRAG_THRESHOLD_PX = 6;

/**
 * Attaches pointer-based drag handling to a grip element. Dragging starts after
 * a small movement threshold. Nothing changes until the pointer is released
 * over a valid target. Escape, pointer cancel, and leaving the window cancel.
 */
export function attachDrag(handle: HTMLElement, source: HTMLElement, options: DragOptions): void {
  handle.addEventListener('pointerdown', (down) => {
    if (down.button !== 0) {
      return;
    }
    const session = createSession(handle, source, options, down);
    session.begin();
  });
}

interface Session {
  begin(): void;
}

function createSession(handle: HTMLElement, source: HTMLElement, options: DragOptions, down: PointerEvent): Session {
  const pointerId = down.pointerId;
  const startX = down.clientX;
  const startY = down.clientY;
  let active = false;
  let ghost: HTMLElement | null = null;
  let indicator: HTMLElement | null = null;
  let current: DropResolution | null = null;

  const removeListeners = (): void => {
    handle.removeEventListener('pointermove', onMove);
    handle.removeEventListener('pointerup', onUp);
    handle.removeEventListener('pointercancel', onCancel);
    handle.removeEventListener('lostpointercapture', onCancel);
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('pointerout', onOut);
    window.removeEventListener('blur', onCancel);
  };

  const cleanup = (): void => {
    removeListeners();
    ghost?.remove();
    indicator?.remove();
    source.classList.remove('is-dragging');
    document.body.classList.remove('is-drag-active');
    if (handle.hasPointerCapture(pointerId)) {
      handle.releasePointerCapture(pointerId);
    }
    ghost = null;
    indicator = null;
    current = null;
    active = false;
  };

  const activate = (): void => {
    active = true;
    source.classList.add('is-dragging');
    document.body.classList.add('is-drag-active');
    ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    ghost.textContent = options.label;
    document.body.append(ghost);
    indicator = document.createElement('div');
    indicator.className = 'drop-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    indicator.textContent = 'Drop here';
    indicator.hidden = true;
    document.body.append(indicator);
  };

  const update = (x: number, y: number): void => {
    if (ghost) {
      ghost.style.transform = `translate(${String(x + 12)}px, ${String(y + 12)}px)`;
    }
    current = options.resolve(x, y);
    if (!indicator) {
      return;
    }
    if (current === null) {
      indicator.hidden = true;
      return;
    }
    const rect = current.target.getBoundingClientRect();
    indicator.hidden = false;
    indicator.dataset['placement'] = current.placement;
    indicator.style.left = `${String(rect.left)}px`;
    indicator.style.width = `${String(rect.width)}px`;
    if (current.placement === 'inside') {
      indicator.style.top = `${String(rect.top)}px`;
      indicator.style.height = `${String(rect.height)}px`;
    } else {
      indicator.style.top = `${String(current.placement === 'before' ? rect.top - 2 : rect.bottom - 2)}px`;
      indicator.style.height = '4px';
    }
  };

  function onMove(event: PointerEvent): void {
    if (event.pointerId !== pointerId) {
      return;
    }
    if (!active) {
      const distance = Math.hypot(event.clientX - startX, event.clientY - startY);
      if (distance < DRAG_THRESHOLD_PX) {
        return;
      }
      activate();
    }
    event.preventDefault();
    update(event.clientX, event.clientY);
  }

  function onUp(event: PointerEvent): void {
    if (event.pointerId !== pointerId) {
      return;
    }
    if (!active) {
      cleanup();
      return;
    }
    const resolution = options.resolve(event.clientX, event.clientY);
    cleanup();
    resolution?.commit();
  }

  function onCancel(): void {
    cleanup();
  }

  function onKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cleanup();
    }
  }

  function onOut(event: PointerEvent): void {
    if (event.relatedTarget === null) {
      cleanup();
    }
  }

  return {
    begin() {
      handle.setPointerCapture(pointerId);
      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onUp);
      handle.addEventListener('pointercancel', onCancel);
      handle.addEventListener('lostpointercapture', onCancel);
      document.addEventListener('keydown', onKey, true);
      document.addEventListener('pointerout', onOut);
      window.addEventListener('blur', onCancel);
    },
  };
}
