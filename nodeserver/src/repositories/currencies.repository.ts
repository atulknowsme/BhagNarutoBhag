export const currenciesRepository = {
  async getWallet(userId: string) {
    return { userId, coins: 0, gems: 0 };
  },
};
