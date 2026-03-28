import { profilesRepository } from '../repositories/profiles.repository.js';

export const profileService = {
  async getProfile(userId: string) {
    return profilesRepository.getByUserId(userId);
  },
};
