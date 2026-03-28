import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { getDailyLogFilePath } from '../../../src/utils/logger.js';

describe('logger paths', () => {
  it('creates paths inside the nodeserver log directory', () => {
    const filePath = getDailyLogFilePath('development', new Date('2026-03-28T00:00:00.000Z'));
    const testDirectory = dirname(fileURLToPath(import.meta.url));
    const expectedLogDirectory = join(testDirectory, '..', '..', '..', 'log');

    expect(filePath).toBe(join(expectedLogDirectory, 'development-2026-03-28.log'));
  });
});
