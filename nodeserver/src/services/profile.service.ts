import { profilesRepository } from '../repositories/profiles.repository.js';
import { usersRepository } from '../repositories/users.repository.js';

export const profileService = {
  async getProfile(userId: string) {
    const [user, profile] = await Promise.all([
      usersRepository.findByUserId(userId),
      profilesRepository.getByUserId(userId),
    ]);

    if (!user || !profile) {
      return null;
    }

    return {
      id: user.id,
      username: user.username,
      verifiedChannel: user.verified_channel,
      email: user.email,
      mobileNumber: user.mobile_number,
      displayName: profile.display_name,
      avatarUrl: profile.avatar_url,
      wallet: {
        coins: profile.coins,
        gems: profile.gems,
      },
      createdAt: user.created_at,
    };
  },
};
