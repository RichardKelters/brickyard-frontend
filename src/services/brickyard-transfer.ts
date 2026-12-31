import { BRICKYARD_FILE_VERSION, IMPORT_MAX_BYTES } from '@/domain/constants.js';
import { BrickyardSchema, type Brickyard } from '@/domain/schemas.js';
import { validate, type ValidationResult } from '@/domain/validation.js';

export function serializeBrickyard(brickyard: Brickyard): string {
  return `${JSON.stringify({ ...brickyard, version: BRICKYARD_FILE_VERSION }, null, 2)}\n`;
}

export function exportFileName(accountName: string): string {
  return `${accountName}.brickyard.json`;
}

/**
 * Parses an imported file. The account in the file must match the current
 * brickyard, so one account cannot overwrite another's data.
 */
export function parseBrickyardImport(
  text: string,
  expectedAccountName: string,
): ValidationResult<Brickyard> {
  if (new TextEncoder().encode(text).byteLength > IMPORT_MAX_BYTES) {
    return {
      success: false,
      issues: [{ path: '', message: `File is larger than ${String(IMPORT_MAX_BYTES)} bytes` }],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { success: false, issues: [{ path: '', message: 'File is not valid JSON' }] };
  }

  const result = validate(BrickyardSchema, parsed);
  if (!result.success) {
    return result;
  }
  if (result.data.config.accountName !== expectedAccountName) {
    return {
      success: false,
      issues: [
        {
          path: 'config.accountName',
          message: `File belongs to "${result.data.config.accountName}", not "${expectedAccountName}"`,
        },
      ],
    };
  }
  return { success: true, data: result.data };
}

export function formatIssues(issues: readonly { path: string; message: string }[]): string {
  return issues
    .map((issue) => (issue.path === '' ? issue.message : `${issue.path}: ${issue.message}`))
    .join('\n');
}
