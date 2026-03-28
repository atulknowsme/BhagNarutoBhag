export const matchHistoryRepository = {
  async listRecent(userId: string) {
    return { userId, matches: [] };
  },
};
