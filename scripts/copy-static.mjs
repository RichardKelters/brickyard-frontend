// Assembles the static site in dist/: copies public/ assets and vendors the
// browser-ready zod ESM build so the import map in index.html can resolve it.
import { cp } from 'node:fs/promises';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
const zodRoot = new URL('node_modules/zod/', root);
const zodRootPath = fileURLToPath(zodRoot);
const zodSourceDirectory = /(^|\/)src(\/|$)/;
const zodTypeOrSourceMap = /\.(cjs|d\.ts|d\.cts|map)$/;

await cp(new URL('public/', root), dist, { recursive: true });

await cp(zodRoot, new URL('vendor/zod/', dist), {
  recursive: true,
  filter: (source) => {
    const relativePath = relative(zodRootPath, source);
    return !zodSourceDirectory.test(relativePath) && !zodTypeOrSourceMap.test(relativePath);
  },
});
