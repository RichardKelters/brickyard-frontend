import type { Brickyard } from '@/domain/schemas.js';

export interface RepositoryBrick {
  /** Stable repository identifier; stored in a copied brick's `copyId`. */
  readonly id: string;
  readonly category: string;
  readonly text: string;
  readonly hyperlink: string | null;
}

/** In-memory stand-in for a shared predefined-brick service. */
export const PREDEFINED_BRICKS: readonly RepositoryBrick[] = [
  {
    id: 'repo-zod-docs',
    category: 'Reference',
    text: 'Zod schema documentation',
    hyperlink: 'https://zod.dev',
  },
  {
    id: 'repo-mdn-dom',
    category: 'Reference',
    text: 'MDN Web Docs: DOM API',
    hyperlink: 'https://developer.mozilla.org/docs/Web/API/Document_Object_Model',
  },
  {
    id: 'repo-a11y',
    category: 'Accessibility',
    text: 'WAI-ARIA Authoring Practices',
    hyperlink: 'https://www.w3.org/WAI/ARIA/apg/',
  },
  {
    id: 'repo-typescript',
    category: 'Language',
    text: 'TypeScript handbook',
    hyperlink: 'https://www.typescriptlang.org/docs/',
  },
  {
    id: 'repo-vitest',
    category: 'Testing',
    text: 'Vitest getting started guide',
    hyperlink: 'https://vitest.dev/guide/',
  },
  {
    id: 'repo-css-grid',
    category: 'Layout',
    text: 'CSS grid and flexbox patterns',
    hyperlink: 'https://web.dev/learn/css/',
  },
  {
    id: 'repo-color-contrast',
    category: 'Design',
    text: 'Color contrast checklist',
    hyperlink: null,
  },
];

/**
 * Builds the repository list shown in the sidebar. Private bricks from the
 * current brickyard are never listed; public ones are shared as repository
 * entries so they can be copied into other stacks.
 */
export function buildRepositoryBricks(
  brickyard: Brickyard | null,
  seeds: readonly RepositoryBrick[] = PREDEFINED_BRICKS,
): RepositoryBrick[] {
  const shared: RepositoryBrick[] = [];
  for (const stack of brickyard?.stacks ?? []) {
    for (const brick of stack.bricks) {
      if (!brick.private) {
        shared.push({
          id: `shared:${brick.id}`,
          category: 'Shared from this brickyard',
          text: brick.text,
          hyperlink: brick.hyperlink,
        });
      }
    }
  }
  return [...seeds, ...shared];
}

export function filterRepositoryBricks(
  bricks: readonly RepositoryBrick[],
  query: string,
): RepositoryBrick[] {
  const normalized = query.trim().toLowerCase();
  if (normalized === '') {
    return [...bricks];
  }
  return bricks.filter(
    (brick) =>
      brick.text.toLowerCase().includes(normalized) ||
      brick.category.toLowerCase().includes(normalized),
  );
}
