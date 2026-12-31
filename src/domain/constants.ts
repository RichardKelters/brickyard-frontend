export const ACCOUNT_NAME_MIN_LENGTH = 3;
export const ACCOUNT_NAME_MAX_LENGTH = 32;
export const RESERVED_ACCOUNT_NAMES: readonly string[] = [
  'brickyard',
  'help',
  'documentation',
  'config',
  'api',
];

export const STACK_WIDTH_MIN = 220;
export const STACK_WIDTH_MAX = 640;
export const SPACING_MIN = 0;
export const SPACING_MAX = 96;

export const STACK_TITLE_MAX_LENGTH = 80;
export const BRICK_TEXT_MAX_LENGTH = 500;
export const HYPERLINK_MAX_LENGTH = 2048;
export const ID_MAX_LENGTH = 64;
export const EMAIL_MAX_LENGTH = 254;

export const BRICKYARD_FILE_VERSION = 1;
export const IMPORT_MAX_BYTES = 1_000_000;

export const STORAGE_KEY_PREFIX = 'brickyard:v1:';
export const DOCUMENTATION_PATH = '/brickyard/help/index.htm';
export const COMPACT_LAYOUT_MEDIA_QUERY = '(max-width: 720px)';
