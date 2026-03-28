export const cosmeticsRepository = {
  async listOwned(userId: string) {
    return { userId, items: [] };
  },
};
