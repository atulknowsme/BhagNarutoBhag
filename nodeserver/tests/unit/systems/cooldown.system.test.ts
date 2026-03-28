import { cooldownSystem } from '../../../src/systems/cooldown.system.js';

describe('cooldownSystem', () => {
  it('returns true when cooldown has elapsed', () => {
    expect(cooldownSystem.isReady(0, 1000, 1000)).toBe(true);
  });

  it('returns false when cooldown has not elapsed', () => {
    expect(cooldownSystem.isReady(500, 1000, 1200)).toBe(false);
  });
});
