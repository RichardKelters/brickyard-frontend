import { COMPACT_LAYOUT_MEDIA_QUERY } from '@/domain/constants.js';
import {
  addBrick,
  addStack,
  findBrick,
  findStack,
  replaceBrick,
  replaceStack,
  updateConfig,
} from '@/domain/operations.js';
import type { Brick, Brickyard, Stack } from '@/domain/schemas.js';
import type { BrickyardService } from '@/services/local-brickyard-service.js';
import { el, icon, ICON_PATHS } from '@/ui/dom.js';
import { createBrickyardCanvas } from '@/ui/brickyard-view.js';
import { openBrickDialog, openConfigDialog, openStackDialog, openTransferDialog } from '@/ui/dialogs.js';
import { createSidebar } from '@/ui/sidebar.js';
import { SWIPE_MIN_DISTANCE, swipeDirection } from '@/ui/gestures.js';

/** Width in pixels of the right-edge zone where a touch swipe may open the sidebar. */
const EDGE_SWIPE_ZONE = 24;

/**
 * Mounts a brickyard page for an account into the container. The sidebar is
 * closed by default; opening it enters edit mode.
 */
export function mountBrickyardPage(
  container: HTMLElement,
  accountName: string,
  service: BrickyardService,
): void {
  const loaded = service.load(accountName);
  let brickyard: Brickyard = loaded.brickyard;
  let sidebarOpen = false;
  const compactQuery = window.matchMedia(COMPACT_LAYOUT_MEDIA_QUERY);

  const commit = (next: Brickyard): void => {
    brickyard = next;
    service.save(accountName, next);
    render();
  };

  const canvas = createBrickyardCanvas({
    commit,
    editStack: (stack: Stack | null, opener: HTMLElement) => {
      openStackDialog({
        config: brickyard.config,
        stack,
        opener,
        onSave: (saved) => {
          commit(findStack(brickyard, saved.id) ? replaceStack(brickyard, saved) : addStack(brickyard, saved));
        },
      });
    },
    editBrick: (stackId: string, brick: Brick | null, opener: HTMLElement) => {
      openBrickDialog({
        config: brickyard.config,
        brick,
        opener,
        onSave: (saved) => {
          const exists = findBrick(brickyard, saved.id) !== undefined;
          commit(exists ? replaceBrick(brickyard, stackId, saved) : addBrick(brickyard, stackId, saved));
        },
      });
    },
  });

  const sidebar = createSidebar({
    commit,
    openConfig: (opener) => {
      openConfigDialog(brickyard.config, opener, (config) => {
        commit(updateConfig(brickyard, config));
      });
    },
    openTransfer: (opener) => {
      openTransferDialog({
        brickyard,
        opener,
        onImport: (imported) => {
          commit(imported);
        },
      });
    },
  });

  const tabLabel = el('span', { text: 'Edit' });
  const tab = el('button', {
    className: 'sidebar-tab',
    attrs: { type: 'button', 'aria-controls': 'sidebar', 'aria-expanded': 'false', 'aria-label': 'Open editor' },
    children: [icon(ICON_PATHS.settings), tabLabel],
    on: { click: () => { setSidebarOpen(!sidebarOpen, tab); } },
  });

  const sidebarElement = el('aside', {
    className: 'sidebar',
    attrs: { id: 'sidebar', 'aria-label': 'Editor', inert: '' },
    children: [sidebar.element],
  });

  const note = loaded.kind === 'reset'
    ? el('p', {
        className: 'notice notice-warning',
        attrs: { role: 'status' },
        text: 'The saved data for this brickyard could not be read and was reset to an empty brickyard.',
      })
    : null;

  const workspace = el('div', {
    className: 'workspace',
    children: [canvas.element, sidebarElement],
  });

  container.replaceChildren(
    el('div', {
      className: 'brickyard-page',
      children: [...(note ? [note] : []), workspace, tab],
    }),
  );

  function setSidebarOpen(open: boolean, focusTarget: HTMLElement | null = null): void {
    if (sidebarOpen === open) {
      return;
    }
    sidebarOpen = open;
    if (!open && sidebarElement.contains(document.activeElement)) {
      tab.focus();
    }
    render();
    if (open) {
      sidebarElement.querySelector<HTMLElement>('a, input, select, button')?.focus();
    } else {
      focusTarget?.focus();
    }
  }

  function render(): void {
    const compact = compactQuery.matches;
    canvas.render({ brickyard, editMode: sidebarOpen, compact });
    sidebar.update(brickyard);
    sidebarElement.classList.toggle('is-open', sidebarOpen);
    if (sidebarOpen) {
      sidebarElement.removeAttribute('inert');
    } else {
      sidebarElement.setAttribute('inert', '');
    }
    tab.setAttribute('aria-expanded', String(sidebarOpen));
    tab.setAttribute('aria-label', sidebarOpen ? 'Close editor' : 'Open editor');
    tabLabel.textContent = sidebarOpen ? 'Close' : 'Edit';
    tab.classList.toggle('is-open', sidebarOpen);
  }

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !sidebarOpen) {
      return;
    }
    if (document.querySelector('dialog[open]') !== null) {
      return;
    }
    const menu = document.querySelector<HTMLElement>('.menu-panel:popover-open');
    if (menu) {
      event.preventDefault();
      menu.hidePopover();
      menu.parentElement?.querySelector<HTMLElement>('.menu-toggle')?.focus();
      return;
    }
    setSidebarOpen(false, tab);
  });

  compactQuery.addEventListener('change', () => { render(); });

  // Touch-only edge swipes: a left swipe from the right edge opens the editor; a right swipe inside it closes it.
  let touchStart: { x: number; y: number; atEdge: boolean; inSidebar: boolean } | null = null;
  container.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || (event.target as Element).closest('[data-drag-handle]') !== null) {
      touchStart = null;
      return;
    }
    touchStart = {
      x: event.clientX,
      y: event.clientY,
      atEdge: event.clientX >= window.innerWidth - EDGE_SWIPE_ZONE,
      inSidebar: sidebarElement.contains(event.target as Node),
    };
  });
  container.addEventListener('pointerup', (event) => {
    const start = touchStart;
    touchStart = null;
    if (start === null || event.pointerType !== 'touch') {
      return;
    }
    const direction = swipeDirection(event.clientX - start.x, event.clientY - start.y, SWIPE_MIN_DISTANCE);
    if (direction === 'left' && start.atEdge && !sidebarOpen) {
      setSidebarOpen(true);
    } else if (direction === 'right' && start.inSidebar && sidebarOpen) {
      setSidebarOpen(false, tab);
    }
  });

  render();
}
