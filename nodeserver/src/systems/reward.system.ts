export const rewardSystem = {
  calculateMatchCoins(isWinner: boolean) {
    return isWinner ? 100 : 40;
  },
};
