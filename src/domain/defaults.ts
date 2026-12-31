import type { BrickyardConfig, Brickyard } from '@/domain/schemas.js';

export function createDefaultConfig(accountName: string): BrickyardConfig {
  return {
    accountName,
    stackWidth: 320,
    siteBackgroundColor: '#f7f6f3',
    siteBackgroundImage: null,
    defaultStackTitleColor: '#1f2328',
    defaultStackBorderColor: '#8c959f',
    defaultStackBackgroundColor: '#ffffff',
    defaultBrickTextColor: '#1f2328',
    defaultBrickBorderColor: '#d0d7de',
    defaultBrickBackgroundColor: '#f6f8fa',
    padding: 24,
    columnGap: 24,
    stackGap: 12,
  };
}

export function createEmptyBrickyard(accountName: string): Brickyard {
  return {
    version: 1,
    config: createDefaultConfig(accountName),
    stacks: [],
  };
}
