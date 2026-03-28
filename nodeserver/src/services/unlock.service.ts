import { unlocksRepository } from '../repositories/unlocks.repository.js';

export const unlockService = {
  async listForUser(userId: string) {
    return unlocksRepository.listForUser(userId);
  },
};
