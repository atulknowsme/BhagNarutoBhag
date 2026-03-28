export const unlocksRepository = {
  async listForUser(userId: string) {
    return { userId, characters: [], skills: [], cosmetics: [] };
  },
};
