import { rewardSystem } from '../../../src/systems/reward.system.js';

describe('rewardSystem', () => {
  it('gives the winner reward', () => {
    expect(rewardSystem.calculateMatchCoins(true)).toBe(100);
  });

  it('gives the loser reward', () => {
    expect(rewardSystem.calculateMatchCoins(false)).toBe(40);
  });
});
