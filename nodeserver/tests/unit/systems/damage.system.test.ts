import { damageSystem } from '../../../src/systems/damage.system.js';

describe('damageSystem', () => {
  it('subtracts mitigation from base damage', () => {
    expect(damageSystem.applyDamage(100, 35)).toBe(65);
  });

  it('never returns negative damage', () => {
    expect(damageSystem.applyDamage(20, 30)).toBe(0);
  });
});
