import { DOCUMENTATION_PATH } from '@/domain/constants.js';
import { AccountEntrySchema } from '@/domain/schemas.js';
import { validate } from '@/domain/validation.js';
import { el } from '@/ui/dom.js';
import { formActions, formFields, readValues, submitButton, textField } from '@/ui/forms.js';

/** Renders the landing page with a client-side-only account entry form. */
export function renderLanding(root: HTMLElement): void {
  const accountField = textField('accountName', 'Account name', {
    value: '',
    maxLength: 32,
    hint: '3 to 32 characters: lowercase letters, numbers, hyphens, and underscores.',
  });
  const emailField = textField('email', 'Email address', {
    type: 'email',
    maxLength: 254,
    hint: 'Used to verify that a real person owns the account. Verification is not available in this demo, and no email is sent.',
  });
  const fields = [accountField, emailField];
  const controls = formFields(fields);

  const preview = el('p', {
    className: 'url-preview',
    attrs: { 'aria-live': 'polite' },
  });
  const host = window.location.host || 'kelters.nl';
  const updatePreview = (): void => {
    const name = accountField.read();
    const value = typeof name === 'string' ? name.trim().toLowerCase() : '';
    preview.textContent = `${host}/${value === '' ? 'your-account' : value}`;
  };
  accountField.root.querySelector('input')?.addEventListener('input', updatePreview);
  updatePreview();

  const form = el('form', {
    className: 'landing-form',
    attrs: { novalidate: '', 'aria-label': 'Open a brickyard' },
    children: [
      controls.summary,
      accountField.root,
      preview,
      emailField.root,
      el('p', {
        className: 'notice',
        text: 'Demo mode: brickyards are stored only in this browser. Accounts are not created and no email is sent.',
      }),
      formActions(submitButton('Open brickyard')),
    ],
    on: {
      submit: (event) => {
        event.preventDefault();
        controls.clearErrors();
        const result = validate(AccountEntrySchema, readValues(fields));
        if (!result.success) {
          controls.showIssues(result.issues);
          return;
        }
        window.location.assign(`/${result.data.accountName}`);
      },
    },
  });

  root.replaceChildren(
    el('section', {
      className: 'landing',
      children: [
        el('header', {
          className: 'landing-header',
          children: [
            el('p', { className: 'eyebrow', text: 'Brickyard' }),
            el('h1', { text: 'Arrange what matters, one brick at a time' }),
            el('p', {
              className: 'lede',
              text: 'Brickyard turns links and notes into stacks on a single, scrollable canvas. Claim an account name to get your own page.',
            }),
          ],
        }),
        form,
        el('p', {
          className: 'landing-footer',
          children: [el('a', { attrs: { href: DOCUMENTATION_PATH }, text: 'Read the documentation' })],
        }),
      ],
    }),
  );
}

/** Renders a visible not-found view with a link back to the landing page. */
export function renderNotFound(root: HTMLElement): void {
  root.replaceChildren(
    el('section', {
      className: 'landing not-found',
      children: [
        el('h1', { text: 'Page not found' }),
        el('p', { text: 'This address does not match a Brickyard page.' }),
        el('a', { className: 'button button-primary', attrs: { href: '/' }, text: 'Go to the landing page' }),
      ],
    }),
  );
}

/** Renders the documentation link used when the help page is reached through the app shell. */
export function renderDocumentationLink(root: HTMLElement): void {
  root.replaceChildren(
    el('section', {
      className: 'landing not-found',
      children: [
        el('h1', { text: 'Documentation' }),
        el('a', { className: 'button button-primary', attrs: { href: DOCUMENTATION_PATH }, text: 'Open the documentation' }),
      ],
    }),
  );
}
