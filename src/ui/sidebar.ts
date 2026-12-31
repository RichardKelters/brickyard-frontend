import { DOCUMENTATION_PATH } from '@/domain/constants.js';
import { addBrick, createBrickFromRepository } from '@/domain/operations.js';
import { buildRepositoryBricks, filterRepositoryBricks, PREDEFINED_BRICKS, type RepositoryBrick } from '@/domain/repository.js';
import type { Brickyard } from '@/domain/schemas.js';
import { attachDrag } from '@/ui/drag.js';
import { el, icon, ICON_PATHS } from '@/ui/dom.js';
import { findBrickDrop } from '@/ui/brickyard-view.js';

export interface SidebarActions {
  commit(next: Brickyard): void;
  openConfig(opener: HTMLElement): void;
  openTransfer(opener: HTMLElement): void;
}

export interface Sidebar {
  readonly element: HTMLElement;
  /** Refreshes the stack selector and the repository list without recreating the search field. */
  update(brickyard: Brickyard): void;
}

/**
 * Creates the editor sidebar. The search input is created once so typing keeps
 * focus; only the result list is rebuilt when the query changes.
 */
export function createSidebar(actions: SidebarActions, headingId: string): Sidebar {
  let current: Brickyard | null = null;
  let repository: RepositoryBrick[] = [...PREDEFINED_BRICKS];
  let query = '';

  const stackSelect = el('select', {
    className: 'field-control',
    attrs: { id: 'sidebar-target-stack', 'aria-label': 'Stack to add predefined bricks to' },
  });
  const list = el('ul', { className: 'repository-list', attrs: { 'aria-label': 'Predefined bricks' } });
  const search = el('input', {
    className: 'field-control',
    attrs: { type: 'search', id: 'repository-search', placeholder: 'Search bricks', 'aria-label': 'Search predefined bricks', autocomplete: 'off', maxlength: '80' },
    on: {
      input: () => {
        query = search.value;
        renderList();
      },
    },
  });

  const addFromRepository = (entry: RepositoryBrick): void => {
    if (current === null || stackSelect.value === '') {
      return;
    }
    actions.commit(addBrick(current, stackSelect.value, createBrickFromRepository(entry), 'end'));
  };

  const renderList = (): void => {
    const items = filterRepositoryBricks(repository, query);
    if (items.length === 0) {
      list.replaceChildren(el('li', { className: 'empty', text: 'No matching bricks.' }));
      return;
    }
    list.replaceChildren(...items.map((entry) => {
      const grip = el('span', {
        className: 'grip',
        attrs: { 'aria-hidden': 'true', 'data-drag-handle': '' },
        children: [icon(ICON_PATHS.grip)],
      });
      const addButton = el('button', {
        className: 'button button-small',
        attrs: { type: 'button', 'aria-label': `Add "${entry.text}" to the selected stack` },
        text: 'Add',
        on: { click: () => { addFromRepository(entry); } },
      });
      const item = el('li', {
        className: 'repository-item',
        children: [
          grip,
          el('div', {
            className: 'repository-text',
            children: [
              el('span', { className: 'repository-category', text: entry.category }),
              el('span', { text: entry.text }),
            ],
          }),
          addButton,
        ],
      });
      attachDrag(grip, item, {
        label: `Add ${entry.text}`,
        resolve: (x, y) => {
          const drop = findBrickDrop(x, y, null);
          if (drop === null || current === null) {
            return null;
          }
          const { stackId, position, target, placement } = drop;
          return {
            target,
            placement,
            commit: () => {
              if (current) {
                actions.commit(addBrick(current, stackId, createBrickFromRepository(entry), position));
              }
            },
          };
        },
      });
      return item;
    }));
  };

  const repositorySection = el('section', {
    className: 'panel',
    attrs: { 'aria-labelledby': 'predefined-heading' },
    children: [
      el('header', {
        className: 'panel-header',
        children: [el('h3', { attrs: { id: 'predefined-heading' }, text: 'Predefined bricks' }), search],
      }),
      el('div', {
        className: 'panel-body',
        children: [
          el('label', { className: 'field-label', attrs: { for: 'sidebar-target-stack' }, text: 'Add to stack' }),
          stackSelect,
          list,
        ],
      }),
    ],
  });

  const brickyardSection = el('section', {
    className: 'panel',
    attrs: { 'aria-labelledby': 'brickyard-heading' },
    children: [
      el('header', { className: 'panel-header', children: [el('h3', { attrs: { id: 'brickyard-heading' }, text: 'Brickyard' })] }),
      el('div', {
        className: 'panel-body action-list',
        children: [
          el('a', {
            className: 'button',
            attrs: { href: DOCUMENTATION_PATH, target: '_blank', rel: 'noopener noreferrer' },
            text: 'Documentation',
          }),
          el('button', {
            className: 'button',
            attrs: { type: 'button' },
            text: 'Configuration',
            on: { click: (event) => { actions.openConfig(event.currentTarget as HTMLElement); } },
          }),
          el('button', {
            className: 'button',
            attrs: { type: 'button' },
            text: 'Export / Import',
            on: { click: (event) => { actions.openTransfer(event.currentTarget as HTMLElement); } },
          }),
        ],
      }),
    ],
  });

  const element = el('aside', {
    className: 'sidebar',
    attrs: { id: 'sidebar', 'aria-labelledby': headingId },
    children: [
      el('header', {
        className: 'sidebar-header',
        children: [el('h2', { attrs: { id: headingId, tabindex: '-1' }, text: 'Edit brickyard' })],
      }),
      el('div', { className: 'sidebar-body', children: [brickyardSection, repositorySection] }),
    ],
  });

  renderList();

  return {
    element,
    update(brickyard: Brickyard): void {
      current = brickyard;
      repository = buildRepositoryBricks(brickyard);
      const previous = stackSelect.value;
      stackSelect.replaceChildren(...brickyard.stacks.map((stack) => el('option', { attrs: { value: stack.id }, text: stack.title || 'Untitled stack' })));
      const stillPresent = brickyard.stacks.some((stack) => stack.id === previous);
      stackSelect.value = stillPresent ? previous : (brickyard.stacks[0]?.id ?? '');
      stackSelect.disabled = brickyard.stacks.length === 0;
      renderList();
    },
  };
}
