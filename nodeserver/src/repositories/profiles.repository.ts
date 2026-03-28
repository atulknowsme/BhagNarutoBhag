export const profilesRepository = {
  async getByUserId(userId: string) {
    return { userId, coins: 0, gems: 0 };
  },
};
