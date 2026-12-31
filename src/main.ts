import { parseRoute } from '@/app/route.js';
import { mountBrickyardPage } from '@/app/brickyard-app.js';
import { createLocalBrickyardService } from '@/services/local-brickyard-service.js';
import { renderDocumentationLink, renderLanding, renderNotFound } from '@/ui/landing-view.js';

/** Returns window.localStorage, or null when storage is disabled by the browser. */
function resolveStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function start(): void {
  const root = document.getElementById('app');
  if (!(root instanceof HTMLElement)) {
    throw new Error('Missing #app mount point');
  }

  const route = parseRoute(window.location.pathname);
  switch (route.kind) {
    case 'landing':
      renderLanding(root);
      break;
    case 'brickyard':
      mountBrickyardPage(root, route.accountName, createLocalBrickyardService(resolveStorage()));
      break;
    case 'documentation':
      renderDocumentationLink(root);
      break;
    case 'not-found':
      renderNotFound(root);
      break;
  }
}

start();
