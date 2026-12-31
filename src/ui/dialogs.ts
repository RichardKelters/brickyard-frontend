import {
  BrickSchema,
  BrickyardConfigSchema,
  StackSchema,
  type Brick,
  type BrickyardConfig,
  type Brickyard,
  type Stack,
} from '@/domain/schemas.js';
import { validate } from '@/domain/validation.js';
import { resolveBrickStyle, resolveStackStyle } from '@/domain/styles.js';
import { STACK_TITLE_MAX_LENGTH, BRICK_TEXT_MAX_LENGTH, HYPERLINK_MAX_LENGTH } from '@/domain/constants.js';
import { createId } from '@/domain/ids.js';
import { exportFileName, parseBrickyardImport, serializeBrickyard } from '@/services/brickyard-transfer.js';
import { el } from '@/ui/dom.js';
import { openDialog, confirmAction } from '@/ui/dialog.js';
import {
  cancelButton,
  checkboxField,
  colorField,
  formActions,
  formFields,
  readValues,
  submitButton,
  textField,
  type FormFields,
} from '@/ui/forms.js';

function buildForm(
  controls: FormFields,
  submitLabel: string,
  onSubmit: () => void,
  onCancel: () => void,
): HTMLFormElement {
  return el('form', {
    className: 'dialog-form',
    attrs: { novalidate: '' },
    children: [
      controls.summary,
      ...controls.fields.map((field) => field.root),
      formActions(cancelButton(onCancel), submitButton(submitLabel)),
    ],
    on: {
      submit: (event) => {
        event.preventDefault();
        onSubmit();
      },
    },
  });

}

export function openConfigDialog(
  config: BrickyardConfig,
  opener: HTMLElement | null,
  onSave: (config: BrickyardConfig) => void,
): void {
  const handle = openDialog('Configuration', opener, 'dialog-wide');
  const fields = [
    textField('stackWidth', 'Stack width (px)', { type: 'number', value: String(config.stackWidth), min: 220, max: 640, hint: 'Between 220 and 640 pixels.' }),
    colorField('siteBackgroundColor', 'Site background color', config.siteBackgroundColor, '#ffffff', false),
    textField('siteBackgroundImage', 'Site background image URL', {
      type: 'url',
      value: config.siteBackgroundImage ?? '',
      maxLength: HYPERLINK_MAX_LENGTH,
      hint: 'Optional. Leave empty for no image.',
    }),
    colorField('defaultStackTitleColor', 'Default stack title color', config.defaultStackTitleColor, '#000000', false),
    colorField('defaultStackBorderColor', 'Default stack border color', config.defaultStackBorderColor, '#000000', false),
    colorField('defaultStackBackgroundColor', 'Default stack background color', config.defaultStackBackgroundColor, '#ffffff', false),
    colorField('defaultBrickTextColor', 'Default brick text color', config.defaultBrickTextColor, '#000000', false),
    colorField('defaultBrickBorderColor', 'Default brick border color', config.defaultBrickBorderColor, '#000000', false),
    colorField('defaultBrickBackgroundColor', 'Default brick background color', config.defaultBrickBackgroundColor, '#ffffff', false),
    textField('columnGap', 'Column gap (px)', { type: 'number', value: String(config.columnGap), min: 0, max: 96 }),
    textField('stackGap', 'Stack gap (px)', { type: 'number', value: String(config.stackGap), min: 0, max: 96 }),
    textField('padding', 'Canvas padding (px)', { type: 'number', value: String(config.padding), min: 0, max: 96 }),
  ];
  const controls = formFields(fields);
  const form = buildForm(
    controls,
    'Save configuration',
    () => {
      const values = readValues(fields);
      const candidate = {
        ...values,
        accountName: config.accountName,
        siteBackgroundImage: values['siteBackgroundImage'] === '' ? null : values['siteBackgroundImage'],
      };
      const result = validate(BrickyardConfigSchema, candidate);
      if (!result.success) {
        controls.showIssues(result.issues);
        return;
      }
      onSave(result.data);
      handle.close();
    },
    () => { handle.close(); },
  );
  handle.body.append(form);
  fields[0]?.root.querySelector('input')?.focus();
}

export function openStackDialog(options: {
  readonly config: BrickyardConfig;
  readonly stack: Stack | null;
  readonly opener: HTMLElement | null;
  readonly onSave: (stack: Stack) => void;
}): void {
  const { config, stack, opener, onSave } = options;
  const style = stack ? resolveStackStyle(config, stack) : resolveStackStyle(config, emptyStack());
  const handle = openDialog(stack ? 'Edit stack' : 'Add stack', opener);
  const fields = [
    textField('title', 'Title', { value: stack?.title ?? '', maxLength: STACK_TITLE_MAX_LENGTH }),
    colorField('titleColor', 'Title text color', stack?.titleColor ?? null, style.titleColor, true),
    colorField('borderColor', 'Border color', stack?.borderColor ?? null, style.borderColor, true),
    colorField('backgroundColor', 'Background color', stack?.backgroundColor ?? null, style.backgroundColor, true),
    checkboxField('collapsed', 'Collapsed', stack?.collapsed ?? false),
  ];
  const controls = formFields(fields);
  const form = buildForm(
    controls,
    stack ? 'Save stack' : 'Add stack',
    () => {
      const candidate = {
        id: stack?.id ?? createId(),
        bricks: stack?.bricks ?? [],
        ...readValues(fields),
      };
      const result = validate(StackSchema, candidate);
      if (!result.success) {
        controls.showIssues(result.issues);
        return;
      }
      onSave(result.data);
      handle.close();
    },
    () => { handle.close(); },
  );
  handle.body.append(form);
  fields[0]?.root.querySelector('input')?.focus();
}

export function openBrickDialog(options: {
  readonly config: BrickyardConfig;
  readonly brick: Brick | null;
  readonly opener: HTMLElement | null;
  readonly onSave: (brick: Brick) => void;
}): void {
  const { config, brick, opener, onSave } = options;
  const style = resolveBrickStyle(config, brick ?? emptyBrick());
  const handle = openDialog(brick ? 'Edit brick' : 'Add brick', opener);
  const fields = [
    textField('text', 'Text', { value: brick?.text ?? '', maxLength: BRICK_TEXT_MAX_LENGTH, multiline: true, rows: 3 }),
    textField('hyperlink', 'Hyperlink (optional)', {
      type: 'url',
      value: brick?.hyperlink ?? '',
      maxLength: HYPERLINK_MAX_LENGTH,
      hint: 'Absolute http:// or https:// URL.',
    }),
    colorField('textColor', 'Text color', brick?.textColor ?? null, style.textColor, true),
    colorField('borderColor', 'Border color', brick?.borderColor ?? null, style.borderColor, true),
    colorField('backgroundColor', 'Background color', brick?.backgroundColor ?? null, style.backgroundColor, true),
    checkboxField('private', 'Private (do not share as a predefined brick)', brick?.private ?? false),
  ];
  const controls = formFields(fields);
  const form = buildForm(
    controls,
    brick ? 'Save brick' : 'Add brick',
    () => {
      const values = readValues(fields);
      const candidate = {
        id: brick?.id ?? createId(),
        copyId: brick?.copyId ?? '',
        ...values,
        hyperlink: values['hyperlink'] === '' ? null : values['hyperlink'],
      };
      const result = validate(BrickSchema, candidate);
      if (!result.success) {
        controls.showIssues(result.issues);
        return;
      }
      onSave(result.data);
      handle.close();
    },
    () => { handle.close(); },
  );
  handle.body.append(form);
  fields[0]?.root.querySelector<HTMLElement>('textarea, input')?.focus();
}

export function openTransferDialog(options: {
  readonly brickyard: Brickyard;
  readonly opener: HTMLElement | null;
  readonly onImport: (brickyard: Brickyard) => void;
}): void {
  const { brickyard, opener, onImport } = options;
  const accountName = brickyard.config.accountName;
  const handle = openDialog('Export / Import', opener, 'dialog-wide');

  const exportButton = el('button', {
    className: 'button',
    attrs: { type: 'button' },
    text: 'Download JSON',
    on: {
      click: () => { downloadJson(exportFileName(accountName), serializeBrickyard(brickyard)); },
    },
  });

  const importField = textField('json', 'Brickyard JSON (paste or choose a file)', {
    multiline: true,
    rows: 10,
  });
  const importControls = formFields([importField]);
  const fileInput = el('input', {
    attrs: { type: 'file', accept: 'application/json,.json' },
    on: {
      change: () => {
        const file = fileInput.files?.[0];
        if (file) {
          void file.text().then((text) => {
            (importField.root.querySelector('textarea') as HTMLTextAreaElement).value = text;
          });
        }
      },
    },
  });

  const importButton = el('button', {
    className: 'button button-primary',
    attrs: { type: 'button' },
    text: 'Import and replace',
    on: {
      click: () => {
        const text = (importField.root.querySelector('textarea') as HTMLTextAreaElement).value;
        const result = parseBrickyardImport(text, accountName);
        if (!result.success) {
          importControls.showIssues(result.issues);
          return;
        }
        importControls.clearErrors();
        void confirmAction(
          'Replace the current brickyard with the imported data? The current data will be overwritten.',
          importButton,
          'Replace brickyard',
        ).then((confirmed) => {
          if (confirmed) {
            onImport(result.data);
            handle.close();
          }
        });
      },
    },
  });

  handle.body.append(
    el('section', {
      className: 'transfer-section',
      children: [
        el('h3', { text: 'Export' }),
        el('p', { className: 'field-hint', text: `Downloads ${exportFileName(accountName)} with pretty-printed JSON.` }),
        exportButton,
      ],
    }),
    el('section', {
      className: 'transfer-section',
      children: [
        el('h3', { text: 'Import' }),
        el('p', { className: 'field-hint', text: 'Imported data is validated before anything is replaced. Unknown properties are rejected.' }),
        el('label', { className: 'field-label', attrs: { for: 'import-file' }, text: 'JSON file' }),
        el('div', { attrs: { id: 'import-file' }, children: [fileInput] }),
        importField.root,
        importControls.summary,
        el('div', { className: 'dialog-actions', children: [importButton] }),
      ],
    }),
  );
}

function downloadJson(fileName: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const anchor = el('a', { attrs: { href: url, download: fileName } });
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => { URL.revokeObjectURL(url); }, 0);
}

function emptyStack(): Stack {
  return { id: '', title: '', titleColor: null, borderColor: null, backgroundColor: null, collapsed: false, bricks: [] };
}

function emptyBrick(): Brick {
  return {
    id: '',
    copyId: '',
    text: '',
    hyperlink: null,
    textColor: null,
    borderColor: null,
    backgroundColor: null,
    private: false,
  };
}
