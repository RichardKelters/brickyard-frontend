import { el, icon, ICON_PATHS } from '@/ui/dom.js';

export interface DialogHandle {
  readonly dialog: HTMLDialogElement;
  readonly body: HTMLElement;
  close(): void;
}

const openers = new WeakMap<HTMLDialogElement, HTMLElement | null>();

/**
 * Creates a native modal dialog and opens it. Focus returns to the opener when
 * the dialog closes, and the dialog is removed from the DOM afterwards.
 */
export function openDialog(title: string, opener: HTMLElement | null, className = ''): DialogHandle {
  const body = el('div', { className: 'dialog-body' });
  const dialog = el('dialog', {
    className: `dialog ${className}`.trim(),
    attrs: { 'aria-label': title },
    children: [
      el('header', {
        className: 'dialog-header',
        children: [
          el('h2', { text: title }),
          el('button', {
            className: 'icon-button',
            attrs: { type: 'button', 'aria-label': 'Close dialog' },
            children: [icon(ICON_PATHS.close)],
            on: { click: () => { dialog.close(); } },
          }),
        ],
      }),
      body,
    ],
  });
  dialog.addEventListener('close', () => {
    const returnTo = openers.get(dialog);
    dialog.remove();
    if (returnTo?.isConnected) {
      returnTo.focus();
    }
  });
  openers.set(dialog, opener);
  document.body.append(dialog);
  dialog.showModal();
  return { dialog, body, close: () => { dialog.close(); } };
}


/** Resolves true when the user confirms, false when they cancel or close. */
export function confirmAction(message: string, opener: HTMLElement | null, confirmLabel: string): Promise<boolean> {
  return new Promise((resolve) => {
    const handle = openDialog('Please confirm', opener, 'dialog-confirm');
    let confirmed = false;
    handle.body.append(
      el('p', { text: message }),
      el('div', {
        className: 'dialog-actions',
        children: [
          el('button', {
            className: 'button',
            attrs: { type: 'button' },
            text: 'Cancel',
            on: { click: () => { handle.close(); } },
          }),
          el('button', {
            className: 'button button-danger',
            attrs: { type: 'button' },
            text: confirmLabel,
            on: {
              click: () => {
                confirmed = true;
                handle.close();
              },
            },
          }),
        ],
      }),
    );
    handle.dialog.addEventListener('close', () => { resolve(confirmed); }, { once: true });
  });
}
