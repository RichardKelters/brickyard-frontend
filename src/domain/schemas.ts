import { z } from 'zod';
import {
  ACCOUNT_NAME_MAX_LENGTH,
  ACCOUNT_NAME_MIN_LENGTH,
  BRICKYARD_FILE_VERSION,
  BRICK_TEXT_MAX_LENGTH,
  EMAIL_MAX_LENGTH,
  HYPERLINK_MAX_LENGTH,
  ID_MAX_LENGTH,
  RESERVED_ACCOUNT_NAMES,
  SPACING_MAX,
  SPACING_MIN,
  STACK_TITLE_MAX_LENGTH,
  STACK_WIDTH_MAX,
  STACK_WIDTH_MIN,
} from '@/domain/constants.js';

const HEX_COLOR_PATTERN = /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const ACCOUNT_NAME_PATTERN = /^[a-z0-9_-]+$/;

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export const AccountNameSchema = z
  .string({ error: 'Enter an account name.' })
  .trim()
  .toLowerCase()
  .min(ACCOUNT_NAME_MIN_LENGTH, { error: 'Use at least 3 characters.' })
  .max(ACCOUNT_NAME_MAX_LENGTH, { error: 'Use no more than 32 characters.' })
  .regex(ACCOUNT_NAME_PATTERN, {
    error: 'Use only lowercase letters, numbers, hyphens, and underscores.',
  })
  .refine((name) => !RESERVED_ACCOUNT_NAMES.includes(name), {
    error: 'This name is reserved. Choose another account name.',
  });

export const EmailAddressSchema = z
  .string({ error: 'Enter an email address.' })
  .trim()
  .max(EMAIL_MAX_LENGTH, { error: 'Use no more than 254 characters.' })
  .pipe(z.email({ error: 'Enter a valid email address.' }));

export const HexColorSchema = z
  .string({ error: 'Enter a color.' })
  .regex(HEX_COLOR_PATTERN, { error: 'Use a CSS hex color such as #1f6feb.' });

export const NullableHexColorSchema = HexColorSchema.nullable();

export const HttpUrlSchema = z
  .string({ error: 'Enter a URL.' })
  .trim()
  .max(HYPERLINK_MAX_LENGTH, { error: 'Use no more than 2048 characters.' })
  .refine(isHttpUrl, { error: 'Enter an absolute http:// or https:// URL.' });

export const NullableHttpUrlSchema = HttpUrlSchema.nullable();

const NumberSchema = z
  .number({ error: 'Enter a number.' })
  .int({ error: 'Use a whole number.' });

export const StackWidthSchema = NumberSchema
  .min(STACK_WIDTH_MIN, { error: `Use at least ${String(STACK_WIDTH_MIN)} pixels.` })
  .max(STACK_WIDTH_MAX, { error: `Use no more than ${String(STACK_WIDTH_MAX)} pixels.` });

export const SpacingSchema = NumberSchema
  .min(SPACING_MIN, { error: `Use at least ${String(SPACING_MIN)} pixels.` })
  .max(SPACING_MAX, { error: `Use no more than ${String(SPACING_MAX)} pixels.` });

export const StackTitleSchema = z
  .string({ error: 'Enter a title.' })
  .trim()
  .min(1, { error: 'Enter a title.' })
  .max(STACK_TITLE_MAX_LENGTH, { error: 'Use no more than 80 characters.' });

export const BrickTextSchema = z
  .string({ error: 'Enter brick text.' })
  .trim()
  .min(1, { error: 'Enter brick text.' })
  .max(BRICK_TEXT_MAX_LENGTH, { error: 'Use no more than 500 characters.' });

export const EntityIdSchema = z.string().min(1).max(ID_MAX_LENGTH);

export const BrickyardConfigSchema = z.strictObject({
  accountName: AccountNameSchema,
  stackWidth: StackWidthSchema,
  siteBackgroundColor: HexColorSchema,
  siteBackgroundImage: NullableHttpUrlSchema,
  defaultStackTitleColor: HexColorSchema,
  defaultStackBorderColor: HexColorSchema,
  defaultStackBackgroundColor: HexColorSchema,
  defaultBrickTextColor: HexColorSchema,
  defaultBrickBorderColor: HexColorSchema,
  defaultBrickBackgroundColor: HexColorSchema,
  padding: SpacingSchema,
  columnGap: SpacingSchema,
  stackGap: SpacingSchema,
});

export const BrickSchema = z.strictObject({
  id: EntityIdSchema,
  copyId: z.string().max(ID_MAX_LENGTH),
  text: BrickTextSchema,
  hyperlink: NullableHttpUrlSchema,
  textColor: NullableHexColorSchema,
  borderColor: NullableHexColorSchema,
  backgroundColor: NullableHexColorSchema,
  private: z.boolean(),
});

export const StackSchema = z.strictObject({
  id: EntityIdSchema,
  title: StackTitleSchema,
  titleColor: NullableHexColorSchema,
  borderColor: NullableHexColorSchema,
  backgroundColor: NullableHexColorSchema,
  collapsed: z.boolean(),
  bricks: z.array(BrickSchema),
});

export const BrickyardSchema = z
  .strictObject({
    version: z.literal(BRICKYARD_FILE_VERSION),
    config: BrickyardConfigSchema,
    stacks: z.array(StackSchema),
  })
  .superRefine((brickyard, context) => {
    const seen = new Set<string>();
    const register = (id: string, path: (string | number)[]): void => {
      if (seen.has(id)) {
        context.addIssue({
          code: 'custom',
          message: `Duplicate id "${id}".`,
          path,
        });
      }
      seen.add(id);
    };

    brickyard.stacks.forEach((stack, stackIndex) => {
      register(stack.id, ['stacks', stackIndex, 'id']);
      stack.bricks.forEach((brick, brickIndex) => {
        register(brick.id, ['stacks', stackIndex, 'bricks', brickIndex, 'id']);
      });
    });
  });

export type AccountName = z.infer<typeof AccountNameSchema>;
export type EmailAddress = z.infer<typeof EmailAddressSchema>;
export type BrickyardConfig = z.infer<typeof BrickyardConfigSchema>;
export type Brick = z.infer<typeof BrickSchema>;
export type Stack = z.infer<typeof StackSchema>;
export type Brickyard = z.infer<typeof BrickyardSchema>;

/** Landing-page entry form. Email is validated only; it is never stored. */
export const AccountEntrySchema = z.strictObject({
  accountName: AccountNameSchema,
  email: EmailAddressSchema,
});
export type AccountEntry = z.infer<typeof AccountEntrySchema>;
