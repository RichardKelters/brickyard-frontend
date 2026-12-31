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
