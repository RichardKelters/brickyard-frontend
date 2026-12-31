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
  /** Refreshes the repository list without recreating the search field. */
  update(brickyard: Brickyard): void;
}

/**
 * Creates the editor sidebar. The search input is created once so typing keeps
 * focus; only the result list is rebuilt when the query changes.
 */
export function createSidebar(actions: SidebarActions): Sidebar {
  let current: Brickyard | null = null;
  let repository: RepositoryBrick[] = [...PREDEFINED_BRICKS];
  let query = '';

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
    className: 'stack',
    attrs: { 'aria-label': 'Predefined bricks' },
    children: [
      el('header', {
        className: 'stack-header',
        children: [search],
      }),
      el('div', {
        className: 'repository-body',
        children: [list],
      }),
    ],
  });

  const brickyardSection = el('section', {
    className: 'stack',
    attrs: { 'aria-labelledby': 'brickyard-heading' },
    children: [
      el('header', { className: 'stack-header', children: [el('h2', { className: 'stack-title', attrs: { id: 'brickyard-heading' }, text: 'Brickyard' })] }),
      el('ul', {
        className: 'stack-bricks',
        children: [
          el('li', { children: [el('a', {
            className: 'brick sidebar-action',
            attrs: { href: DOCUMENTATION_PATH, target: '_blank', rel: 'noopener noreferrer' },
            text: 'Documentation',
          })] }),
          el('li', { children: [el('button', {
            className: 'brick sidebar-action',
            attrs: { type: 'button' },
            text: 'Configuration',
            on: { click: (event) => { actions.openConfig(event.currentTarget as HTMLElement); } },
          })] }),
          el('li', { children: [el('button', {
            className: 'brick sidebar-action',
            attrs: { type: 'button' },
            text: 'Export / Import',
            on: { click: (event) => { actions.openTransfer(event.currentTarget as HTMLElement); } },
          })] }),
        ],
      }),
    ],
  });

  const element = el('div', {
    className: 'sidebar-body',
    children: [brickyardSection, repositorySection],
  });

  renderList();

  return {
    element,
    update(brickyard: Brickyard): void {
      current = brickyard;
      repository = buildRepositoryBricks(brickyard);
      renderList();
    },
  };
}
