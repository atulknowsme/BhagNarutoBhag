import { rewardSystem } from '../systems/reward.system.js';

export const rewardService = {
  async settleMatch(isWinner: boolean) {
    return { coins: rewardSystem.calculateMatchCoins(isWinner) };
  },
};
