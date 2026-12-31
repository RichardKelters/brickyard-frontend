import { el } from '@/ui/dom.js';
import type { ValidationIssue } from '@/domain/validation.js';

export interface Field {
  readonly key: string;
  readonly root: HTMLElement;
  /** Raw control value in the shape the zod schema expects. */
  read(): unknown;
  setError(message: string | null): void;
}

export interface FormFields {
  readonly fields: readonly Field[];
  readonly summary: HTMLElement;
  showIssues(issues: readonly ValidationIssue[]): void;
  clearErrors(): void;
}

let fieldCounter = 0;

function nextId(prefix: string): string {
  fieldCounter += 1;
  return `${prefix}-${String(fieldCounter)}`;
}

function buildField(
  key: string,
  labelText: string,
  control: HTMLElement,
  hint: string | null,
  read: () => unknown,
): Field {
  const errorId = nextId('error');
  const hintId = hint ? nextId('hint') : null;
  const errorEl = el('p', { className: 'field-error', attrs: { id: errorId } });
  const hintEl = hint ? el('p', { className: 'field-hint', attrs: { id: hintId ?? '' }, text: hint }) : null;
  const describedBy = [hintId, errorId].filter((id): id is string => id !== null).join(' ');
  for (const input of mainControls(control)) {
    input.setAttribute('aria-describedby', describedBy);
  }
  const root = el('div', {
    className: 'field',
    children: [el('label', { className: 'field-label', text: labelText }), control, hintEl, errorEl],
  });
  return {
    key,
    root,
    read,
    setError(message) {
      errorEl.textContent = message ?? '';
      root.classList.toggle('is-invalid', message !== null);
      for (const input of mainControls(control)) {
        input.setAttribute('aria-invalid', message === null ? 'false' : 'true');
      }
    },
  };
}

function mainControls(control: HTMLElement): HTMLElement[] {
  const nested = Array.from(control.querySelectorAll<HTMLElement>('[data-main]'));
  return control.matches('[data-main]') ? [control, ...nested] : nested;
}

function bindLabel(root: HTMLElement, control: HTMLElement): void {
  const id = nextId('field');
  control.id = id;
  root.querySelector('label')?.setAttribute('for', id);
}

export interface TextFieldOptions {
  readonly type?: 'text' | 'url' | 'email' | 'number';
  readonly value?: string;
  readonly maxLength?: number;
  readonly min?: number;
  readonly max?: number;
  readonly hint?: string;
  readonly multiline?: boolean;
  readonly rows?: number;
}

export function textField(key: string, label: string, options: TextFieldOptions = {}): Field {
  const control = options.multiline
    ? el('textarea', { attrs: { rows: String(options.rows ?? 6), spellcheck: 'false', 'data-main': '' } })
    : el('input', { attrs: { type: options.type ?? 'text', 'data-main': '' } });
  control.value = options.value ?? '';
  if (options.maxLength !== undefined) {
    control.setAttribute('maxlength', String(options.maxLength));
  }
  if (options.min !== undefined) {
    control.setAttribute('min', String(options.min));
  }
  if (options.max !== undefined) {
    control.setAttribute('max', String(options.max));
  }
  const isNumber = options.type === 'number';
  if (isNumber) {
    control.setAttribute('step', '1');
    control.setAttribute('inputmode', 'numeric');
  }
  const field = buildField(key, label, control, options.hint ?? null, () => {
    const raw = control.value;
    if (isNumber) {
      return raw.trim() === '' ? undefined : Number(raw);
    }
    return raw;
  });
  bindLabel(field.root, control);
  return field;
}

export function checkboxField(key: string, label: string, checked: boolean): Field {
  const input = el('input', { attrs: { type: 'checkbox', 'data-main': '' } });
  input.checked = checked;
  const root = el('div', {
    className: 'field field-checkbox',
    children: [
      el('label', { className: 'checkbox-label', children: [input, el('span', { text: label })] }),
      el('p', { className: 'field-error' }),
    ],
  });
  const errorEl = root.querySelector('.field-error');
  return {
    key,
    root,
    read: () => input.checked,
    setError(message) {
      if (errorEl) {
        errorEl.textContent = message ?? '';
      }
      root.classList.toggle('is-invalid', message !== null);
      input.setAttribute('aria-invalid', message === null ? 'false' : 'true');
    },
  };
}

/**
 * A hex color text input. When `nullable`, a "Use default" checkbox sets the
 * value to `null`, meaning the brickyard default applies.
 */
export function colorField(
  key: string,
  label: string,
  value: string | null,
  fallback: string,
  nullable: boolean,
): Field {
  const input = el('input', {
    attrs: { type: 'text', maxlength: '9', placeholder: '#rrggbb', 'data-main': '', autocomplete: 'off' },
  });
  input.value = value ?? fallback;
  const useDefault = el('input', { attrs: { type: 'checkbox' } });
  useDefault.checked = value === null;
  const syncDisabled = (): void => {
    input.disabled = useDefault.checked;
  };
  syncDisabled();
  useDefault.addEventListener('change', syncDisabled);

  const control = el('div', {
    className: 'color-control',
    children: [
      input,
      nullable
        ? el('label', { className: 'checkbox-label', children: [useDefault, el('span', { text: 'Use default' })] })
        : null,
    ],
  });
  const field = buildField(key, label, control, null, () => {
    if (nullable && useDefault.checked) {
      return null;
    }
    return input.value.trim();
  });
  bindLabel(field.root, input);
  return field;
}

export function formFields(fields: readonly Field[]): FormFields {
  const summary = el('div', { className: 'error-summary', attrs: { role: 'alert', hidden: '' } });
  return {
    fields,
    summary,
    clearErrors() {
      for (const field of fields) {
        field.setError(null);
      }
      summary.hidden = true;
      summary.replaceChildren();
    },
    showIssues(issues) {
      this.clearErrors();
      for (const issue of issues) {
        const head = issue.path.split('.')[0] ?? '';
        fields.find((candidate) => candidate.key === head)?.setError(issue.message);
      }
      if (issues.length > 0) {
        summary.hidden = false;
        summary.replaceChildren(
          el('p', { className: 'error-summary-title', text: 'Please fix the following:' }),
          el('ul', {
            children: issues.map((issue) =>
              el('li', { text: issue.path === '' ? issue.message : `${issue.path}: ${issue.message}` }),
            ),
          }),
        );
      }
    },
  };
}

export function readValues(fields: readonly Field[]): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const field of fields) {
    values[field.key] = field.read();
  }
  return values;
}

export function submitButton(label: string): HTMLButtonElement {
  return el('button', { className: 'button button-primary', attrs: { type: 'submit' }, text: label });
}

export function cancelButton(onClick: () => void): HTMLButtonElement {
  return el('button', { className: 'button', attrs: { type: 'button' }, text: 'Cancel', on: { click: onClick } });
}

export function formActions(...children: HTMLElement[]): HTMLElement {
  return el('div', { className: 'dialog-actions', children });
}
