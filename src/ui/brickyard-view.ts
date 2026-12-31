import { brickMoveTarget, stackMoveTarget, type MoveDirection } from '@/domain/navigation.js';
import { moveBrick, moveStack, removeBrick, removeStack, setStackCollapsed, type InsertPosition } from '@/domain/operations.js';
import { resolveBrickStyle, resolveStackStyle } from '@/domain/styles.js';
import type { Brick, Brickyard, Stack } from '@/domain/schemas.js';
import { planColumns, resolveSpacing } from '@/layout/column-layout.js';
import { attachDrag, type Placement } from '@/ui/drag.js';
import { el, icon, ICON_PATHS } from '@/ui/dom.js';
import { confirmAction } from '@/ui/dialog.js';
import { wheelToHorizontal } from '@/ui/gestures.js';
import { menuPosition } from '@/ui/menu-position.js';

export interface CanvasActions {
  commit(next: Brickyard): void;
  editStack(stack: Stack | null, opener: HTMLElement): void;
  editBrick(stackId: string, brick: Brick | null, opener: HTMLElement): void;
}

export interface CanvasState {
  readonly brickyard: Brickyard;
  readonly editMode: boolean;
  readonly compact: boolean;
}

export interface BrickyardCanvas {
  readonly element: HTMLElement;
  render(state: CanvasState): void;
}

export interface DropTarget {
  readonly target: HTMLElement;
  readonly placement: Placement;
  readonly position: InsertPosition;
  readonly stackId: string;
}

const MOVE_LABELS: Readonly<Record<MoveDirection, string>> = {
  up: 'Move up',
  down: 'Move down',
  left: 'Move left',
  right: 'Move right',
};

/** Finds the brick or stack-body drop target under the pointer. */
export function findBrickDrop(x: number, y: number, excludeBrickId: string | null): DropTarget | null {
  for (const element of document.elementsFromPoint(x, y)) {
    if (!(element instanceof HTMLElement)) {
      continue;
    }
    const brick = element.closest<HTMLElement>('[data-brick-id]');
    const brickId = brick?.dataset['brickId'];
    const stackId = brick?.dataset['brickStack'];
    if (brick && brickId !== undefined && stackId !== undefined && brickId !== excludeBrickId) {
      const rect = brick.getBoundingClientRect();
      const before = y < rect.top + rect.height / 2;
      return {
        target: brick,
        placement: before ? 'before' : 'after',
        stackId,
        position: before ? { before: brickId } : { after: brickId },
      };
    }
    const body = element.closest<HTMLElement>('[data-stack-body]');
    const bodyStackId = body?.dataset['stackBody'];
    if (body && bodyStackId !== undefined) {
      return { target: body, placement: 'inside', stackId: bodyStackId, position: 'end' };
    }
  }
  return null;
}

/** Finds the stack under the pointer and returns a before/after position in flat order. */
export function findStackDrop(
  x: number,
  y: number,
  excludeStackId: string,
): { readonly target: HTMLElement; readonly placement: Placement; readonly position: InsertPosition } | null {
  for (const element of document.elementsFromPoint(x, y)) {
    const section = element instanceof HTMLElement ? element.closest<HTMLElement>('[data-stack-id]') : null;
    const stackId = section?.dataset['stackId'];
    if (section && stackId !== undefined && stackId !== excludeStackId) {
      const rect = section.getBoundingClientRect();
      const before = y < rect.top + rect.height / 2;
      return {
        target: section,
        placement: before ? 'before' : 'after',
        position: before ? { before: stackId } : { after: stackId },
      };
    }
  }
  return null;
}

/**
 * Creates the brickyard canvas. Stacks are measured at their natural height,
 * then packed into columns with planColumns. Every render rebuilds the DOM, and
 * focus is restored by data-focus-key.
 */
export function createBrickyardCanvas(actions: CanvasActions): BrickyardCanvas {
  const element = el('main', {
    className: 'canvas',
    attrs: { id: 'canvas', tabindex: '-1' },
  });
  let state: CanvasState | null = null;
  let flatIds: string[] = [];
  let columnIds: string[][] = [];

  const setCanvasVariables = (current: CanvasState): { availableHeight: number; columnGap: number; stackGap: number } => {
    const { config } = current.brickyard;
    const spacing = resolveSpacing(config, current.compact);
    const style = element.style;
    style.setProperty('--canvas-padding', `${String(spacing.padding)}px`);
    style.setProperty('--column-gap', `${String(spacing.columnGap)}px`);
    style.setProperty('--stack-gap', `${String(config.stackGap)}px`);
    style.setProperty('--stack-width', `${String(config.stackWidth)}px`);
    style.setProperty('--site-background', config.siteBackgroundColor);
    style.setProperty(
      '--site-background-image',
      config.siteBackgroundImage === null ? 'none' : `url("${config.siteBackgroundImage.replace(/["\\]/g, '\\$&')}")`,
    );
    const availableHeight = Math.max(0, element.clientHeight - spacing.padding * 2);
    style.setProperty('--available-height', `${String(availableHeight)}px`);
    return { availableHeight, columnGap: spacing.columnGap, stackGap: config.stackGap };
  };

  const renderBrick = (brick: Brick, stack: Stack, current: CanvasState): HTMLElement => {
    const style = resolveBrickStyle(current.brickyard.config, brick);
    const content = brick.hyperlink
      ? el('a', {
          className: 'brick-text',
          attrs: { href: brick.hyperlink, target: '_blank', rel: 'noopener noreferrer' },
          text: brick.text,
        })
      : el('p', { className: 'brick-text', text: brick.text });
    const item = el('li', {
      className: 'brick',
      attrs: { 'data-brick-id': brick.id, 'data-brick-stack': stack.id },
      children: [
        current.editMode ? renderBrickGrip() : null,
        content,
        brick.private ? el('span', { className: 'badge', text: 'Private' }) : null,
        current.editMode ? renderBrickMenu(brick, stack, current) : null,
      ],
    });
    item.style.setProperty('--brick-text', style.textColor);
    item.style.setProperty('--brick-border', style.borderColor);
    item.style.setProperty('--brick-background', style.backgroundColor);
    return item;
  };

  const renderBrickGrip = (): HTMLElement => el('span', {
    className: 'grip',
    attrs: { 'aria-hidden': 'true', 'data-drag-handle': '' },
    children: [icon(ICON_PATHS.grip)],
  });

  const renderStack = (stack: Stack, current: CanvasState): HTMLElement => {
    const style = resolveStackStyle(current.brickyard.config, stack);
    const titleId = `stack-title-${stack.id}`;
    const bodyId = `stack-body-${stack.id}`;
    const collapse = el('button', {
      className: 'icon-button collapse-toggle',
      attrs: {
        type: 'button',
        'aria-expanded': String(!stack.collapsed),
        'aria-controls': bodyId,
        'aria-label': `${stack.collapsed ? 'Expand' : 'Collapse'} stack ${stack.title}`,
        'data-focus-key': `stack:${stack.id}:collapse`,
      },
      children: [icon(ICON_PATHS.chevronLeft)],
      on: {
        click: () => { actions.commit(setStackCollapsed(current.brickyard, stack.id, !stack.collapsed)); },
      },
    });
    const header = el('header', {
      className: 'stack-header',
      children: [
        current.editMode ? renderBrickGrip() : null,
        el('h2', { className: 'stack-title', attrs: { id: titleId }, text: stack.title }),
        collapse,
        current.editMode ? renderStackMenu(stack, current) : null,
      ],
    });
    const body = el('ul', {
      className: 'stack-bricks',
      attrs: { id: bodyId, 'data-stack-body': stack.id, 'aria-labelledby': titleId },
      children: stack.bricks.length === 0
        ? [el('li', { className: 'empty', text: 'No bricks yet.' })]
        : stack.bricks.map((brick) => renderBrick(brick, stack, current)),
    });
    const section = el('section', {
      className: `stack${stack.collapsed ? ' is-collapsed' : ''}`,
      attrs: { 'data-stack-id': stack.id, 'aria-labelledby': titleId },
      children: [header, stack.collapsed ? null : body],
    });
    section.style.setProperty('--stack-title', style.titleColor);
    section.style.setProperty('--stack-border', style.borderColor);
    section.style.setProperty('--stack-background', style.backgroundColor);

    if (current.editMode) {
      const grip = header.querySelector<HTMLElement>('.grip');
      if (grip) {
        attachDrag(grip, section, {
          label: `Move stack ${stack.title}`,
          resolve: (x, y) => {
            const drop = findStackDrop(x, y, stack.id);
            if (!drop || state === null) {
              return null;
            }
            const position = drop.position;
            return {
              target: drop.target,
              placement: drop.placement,
              commit: () => { if (state) actions.commit(moveStack(state.brickyard, stack.id, position)); },
            };
          },
        });
      }
    }
    return section;
  };

  const renderMenu = (
    label: string,
    focusKey: string,
    items: readonly { readonly label: string; readonly disabled?: boolean; readonly danger?: boolean; readonly run: (opener: HTMLElement) => void }[],
  ): HTMLElement => {
    const menu = el('div', { className: 'menu' });
    const toggle = el('button', {
      className: 'icon-button menu-toggle',
      attrs: { type: 'button', 'aria-label': label, 'aria-expanded': 'false', 'data-focus-key': focusKey },
      children: [icon(ICON_PATHS.menu)],
      on: {
        click: () => {
          if (panel.matches(':popover-open')) {
            panel.hidePopover();
          } else {
            panel.showPopover();
            positionMenu(panel, toggle);
          }
        },
      },
    });
    const panel = el('div', {
      className: 'menu-panel',
      attrs: { popover: 'auto', role: 'group', 'aria-label': label },
      children: items.map((item) => el('button', {
        className: `menu-item${item.danger ? ' is-danger' : ''}`,
        attrs: { type: 'button', ...(item.disabled ? { disabled: '' } : {}) },
        text: item.label,
        on: {
          click: () => {
            panel.hidePopover();
            item.run(toggle);
          },
        },
      })),
    });
    panel.addEventListener('toggle', () => {
      toggle.setAttribute('aria-expanded', String(panel.matches(':popover-open')));
    });
    menu.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && panel.matches(':popover-open')) {
        event.stopPropagation();
        event.preventDefault();
        panel.hidePopover();
        toggle.focus();
      }
    });
    menu.append(toggle, panel);
    return menu;
  };

  const positionMenu = (panel: HTMLElement, toggle: HTMLElement): void => {
    const bounds = panel.getBoundingClientRect();
    const position = menuPosition(
      toggle.getBoundingClientRect(),
      { width: bounds.width, height: bounds.height },
      { width: window.innerWidth, height: window.innerHeight },
    );
    panel.style.left = `${String(position.left)}px`;
    panel.style.top = `${String(position.top)}px`;
  };

  element.addEventListener('scroll', () => {
    const panel = element.querySelector<HTMLElement>('.menu-panel:popover-open');
    const toggle = panel?.parentElement?.querySelector<HTMLElement>('.menu-toggle');
    if (panel && toggle) {
      positionMenu(panel, toggle);
    }
  }, true);

  const renderStackMenu = (stack: Stack, current: CanvasState): HTMLElement => {
    const dirs: MoveDirection[] = ['up', 'down', 'left', 'right'];
    const moveRuns = dirs.map((direction) => ({
      label: MOVE_LABELS[direction],
      disabled: stackMoveTarget(flatIds, columnIds, stack.id, direction) === null,
      run: () => {
        const target = stackMoveTarget(flatIds, columnIds, stack.id, direction);
        if (target) {
          actions.commit(moveStack(current.brickyard, stack.id, target));
        }
      },
    }));
    return renderMenu(`Stack actions: ${stack.title}`, `stack:${stack.id}:menu`, [
      { label: 'Edit stack', run: (opener) => { actions.editStack(stack, opener); } },
      { label: 'Add stack', run: (opener) => { actions.editStack(null, opener); } },
      { label: 'Add brick', run: (opener) => { actions.editBrick(stack.id, null, opener); } },
      ...moveRuns,
      {
        label: 'Remove stack',
        danger: true,
        run: (opener) => {
          void confirmAction(`Remove stack "${stack.title}" and all of its bricks?`, opener, 'Remove stack').then((ok) => {
            if (ok) {
              actions.commit(removeStack(current.brickyard, stack.id));
            }
          });
        },
      },
    ]);
  };

  const renderBrickMenu = (brick: Brick, stack: Stack, current: CanvasState): HTMLElement => {
    const dirs: MoveDirection[] = ['up', 'down', 'left', 'right'];
    const moveRuns = dirs.map((direction) => ({
      label: MOVE_LABELS[direction],
      disabled: brickMoveTarget(current.brickyard.stacks, brick.id, direction) === null,
      run: () => {
        const target = brickMoveTarget(current.brickyard.stacks, brick.id, direction);
        if (target) {
          actions.commit(moveBrick(current.brickyard, brick.id, target.stackId, target.position));
        }
      },
    }));
    return renderMenu(`Brick actions: ${brick.text}`, `brick:${brick.id}:menu`, [
      { label: 'Edit brick', run: (opener) => { actions.editBrick(stack.id, brick, opener); } },
      ...moveRuns,
      {
        label: 'Remove brick',
        danger: true,
        run: (opener) => {
          void confirmAction(`Remove brick "${brick.text}"?`, opener, 'Remove brick').then((ok) => {
            if (ok) {
              actions.commit(removeBrick(current.brickyard, brick.id));
            }
          });
        },
      },
    ]);
  };

  const attachBrickDrag = (brick: HTMLElement, brickId: string, label: string): void => {
    const grip = brick.querySelector<HTMLElement>('.grip');
    if (!grip) {
      return;
    }
    attachDrag(grip, brick, {
      label,
      resolve: (x, y) => {
        const drop = findBrickDrop(x, y, brickId);
        if (!drop || state === null) {
          return null;
        }
        const { stackId, position, target, placement } = drop;
        return {
          target,
          placement,
          commit: () => { if (state) actions.commit(moveBrick(state.brickyard, brickId, stackId, position)); },
        };
      },
    });
  };

  const render = (next: CanvasState): void => {
    state = next;
    const focusedKey = document.activeElement instanceof HTMLElement && element.contains(document.activeElement)
      ? document.activeElement.dataset['focusKey']
      : undefined;

    const { availableHeight, columnGap, stackGap } = setCanvasVariables(next);
    const stacks = next.brickyard.stacks;
    flatIds = stacks.map((stack) => stack.id);

    if (stacks.length === 0) {
      columnIds = [];
      element.replaceChildren(
        el('div', {
          className: 'canvas-empty',
          children: [
            el('p', { text: 'This brickyard has no stacks yet.' }),
            next.editMode
              ? el('button', {
                  className: 'button button-primary',
                  attrs: { type: 'button' },
                  text: 'Add the first stack',
                  on: { click: (event) => { actions.editStack(null, event.currentTarget as HTMLElement); } },
                })
              : null,
          ],
        }),
      );
      return;
    }

    // Measure natural heights in a single-column layout, then pack them.
    const sections = stacks.map((stack) => renderStack(stack, next));
    element.replaceChildren(el('div', { className: 'columns measure', children: sections }));
    const plan = planColumns(
      sections.map((section, index) => ({ id: stacks[index]?.id ?? '', height: section.offsetHeight })),
      { availableHeight, columnGap, stackGap },
    );
    columnIds = plan.map((column) => [...column.ids]);

    const byId = new Map(stacks.map((stack, index) => [stack.id, sections[index]]));
    const columns = plan.map((column) => el('div', {
      className: 'column',
      children: column.ids.map((id) => byId.get(id)).filter((node): node is HTMLElement => node !== undefined),
    }));
    element.replaceChildren(el('div', { className: 'columns', children: columns }));

    if (next.editMode) {
      for (const section of sections) {
        const stackId = section.dataset['stackId'] ?? '';
        const stack = stacks.find((candidate) => candidate.id === stackId);
        if (!stack) {
          continue;
        }
        for (const brickItem of section.querySelectorAll<HTMLElement>('[data-brick-id]')) {
          attachBrickDrag(brickItem, brickItem.dataset['brickId'] ?? '', `Move brick in ${stack.title}`);
        }
      }
    }

    if (focusedKey !== undefined) {
      element.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(focusedKey)}"]`)?.focus();
    }
  };

  element.addEventListener('wheel', (event) => {
    const canScroll = element.scrollWidth > element.clientWidth;
    const amount = wheelToHorizontal(event.deltaX, event.deltaY, canScroll);
    if (amount !== null) {
      element.scrollLeft += amount;
      event.preventDefault();
    }
  }, { passive: false });

  const observer = new ResizeObserver(() => {
    if (state !== null) {
      render(state);
    }
  });
  observer.observe(element);

  return { element, render };
}
