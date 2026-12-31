# brickyard-frontend

## Development

Development runs in a VS Code dev container; Node.js and project dependencies
do not need to be installed on the host. Install Docker and the VS Code Dev
Containers extension, open this folder in VS Code, and select **Dev Containers:
Reopen in Container**. The container installs the locked dependencies on
creation and stores `node_modules` in a container-managed Docker volume.

Run these commands in the container terminal:

```sh
npm run typecheck
npm run lint
npm run build
```

The TypeScript source is in `src`; the build emits browser-compatible ES modules
to `dist`. Use `.js` extensions for relative imports so the emitted modules can
run in browsers. The `@/*` TypeScript path alias is for type resolution only:
configure a browser import map or a bundler before using it at runtime. Run
`npm ci` in the container after changing the lockfile. Runtime dependencies are
intentionally not included.

## Scripts

| Command             | Purpose                                                            |
| ------------------- | ------------------------------------------------------------------ |
| `npm run typecheck` | Type-check the source with the strict TypeScript settings.         |
| `npm run lint`      | Lint `src` with ESLint (`strictTypeChecked`).                      |
| `npm test`          | Run the Vitest unit tests (`src/**/*.test.ts`).                    |
| `npm run build`     | Emit `dist/` and copy `public/` plus the vendored `zod` build.     |

## Application

Brickyard arranges links and notes ("bricks") into titled "stacks" on a single,
horizontally scrollable canvas. The app is a static, client-side single-page
application written in TypeScript with native DOM APIs.

### Routes

| Path                         | Content                                                        |
| ---------------------------- | -------------------------------------------------------------- |
| `/`                          | Landing page: choose an account name and open its brickyard.   |
| `/[account]`                 | The account's brickyard. Account names are 3 to 32 characters: lowercase letters, numbers, hyphens, and underscores. |
| `/brickyard/help/index.htm`  | Static documentation page, served directly by the host.        |

Reserved names and any deeper path return the "Page not found" view.

### Hosting

The host must serve `dist/` and fall back to `index.html` for unknown paths so
that `/[account]` loads the application. Without this fallback, a direct visit
to an account URL returns a 404 from the host.

### Browser module resolution

`public/index.html` declares an import map that resolves the bare `zod`
specifier to `/vendor/zod/index.js` and the `@/` alias to the site root. The
build script (`scripts/copy-static.mjs`) copies `zod`'s browser build into
`dist/vendor/zod`, so no bundler or CDN is needed at runtime.

### Validation

All external and stored data is validated with zod. Schemas live in
`src/domain/schemas.ts`, and TypeScript types are inferred from them. Stored
brickyards, imported JSON files, and the landing form are parsed through these
schemas before they are used.

### Data and persistence

- Brickyards are stored only in the browser's `localStorage`. Accounts are not
  created, no email is sent, and email verification is not available. The
  landing page and the documentation both state this.
- **Repository bricks** are assumed to be the built-in seed bricks plus the
  current brickyard's non-private bricks. Adjust `buildRepositoryBricks` in
  `src/domain/repository.ts` if a different source is intended.
- **Export** downloads `[account].brickyard.json`. **Import** accepts a file in
  the same format for the same account and validates it before applying it.

### Interaction

- To move an existing stack or brick without dragging, open its menu and choose
  a move direction. Predefined bricks can be added by dragging them to a stack.
- The editor sidebar is closed by default. Open it with the **Edit** button or
  the right-edge tab. **Escape** closes the editor, a menu, or a dialog.
- The sidebar's Brickyard stack contains documentation, configuration, and
  export/import actions. Search the second stack to filter predefined bricks.
- On touch devices, swipe left from the right 24px edge to open the editor, and
  swipe right inside it to close it.
- The layout is a greedy column packing. Tall stacks are clamped to the
  available height and scroll their bricks internally.

### Source layout

- `src/main.ts`: entry point; routes the URL and mounts the matching view.
- `src/app/`: route parsing and the brickyard page controller.
- `src/domain/`: schemas, constants, immutable operations, navigation, and
  defaults. Exported through `src/domain/index.ts`.
- `src/layout/`: column planning and spacing.
- `src/services/`: the localStorage service and import/export.
- `src/ui/`: DOM helpers, dialogs, forms, drag, gestures, canvas, sidebar, and
  landing views.
- `public/`: `index.html`, `styles.css`, and static pages copied to `dist/`.

Unit tests are colocated with their modules as `*.test.ts`.
