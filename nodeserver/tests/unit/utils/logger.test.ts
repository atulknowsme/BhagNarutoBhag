import { join } from 'node:path';

import { getDailyLogFilePath } from '../../../src/utils/logger.js';

describe('logger paths', () => {
  it('creates paths inside the nodeserver log directory', () => {
    const filePath = getDailyLogFilePath('development', new Date('2026-03-28T00:00:00.000Z'));
    const expectedLogDirectory = join(process.cwd(), 'log');

    expect(filePath).toBe(join(expectedLogDirectory, 'development-2026-03-28.log'));
  });
});
