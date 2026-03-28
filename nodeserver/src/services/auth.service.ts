import { profilesRepository } from '../repositories/profiles.repository.js';
import { usersRepository } from '../repositories/users.repository.js';
import { otpService } from './otp.service.js';

export const authService = {
  async isUsernameAvailable(username: string) {
    return !(await usersRepository.isUsernameTaken(username));
  },

  async requestOtp(input: { channel: 'email' | 'mobile'; target: string }) {
    return otpService.sendOtp(input);
  },

  async verifyOtpAndCreateAccount(input: {
    username: string;
    channel: 'email' | 'mobile';
    target: string;
    otp: string;
  }) {
    const isUsernameTaken = await usersRepository.isUsernameTaken(input.username);
    const existingUser = await usersRepository.findByContact(input.channel, input.target);

    if (isUsernameTaken && (!existingUser || existingUser.username.toLowerCase() !== input.username.toLowerCase())) {
      throw new Error('Username is already taken');
    }

    const verification = await otpService.verifyOtp({
      channel: input.channel,
      target: input.target,
      otp: input.otp,
    });

    if (!verification.verified) {
      throw new Error(verification.reason ?? 'OTP verification failed');
    }

    const user = await usersRepository.upsertVerifiedUser({
      username: input.username,
      channel: input.channel,
      target: input.target,
    });

    await profilesRepository.createProfileAndWallet(user.id, user.username);
    const profile = await profilesRepository.getByUserId(user.id);

    return { user, profile };
  },
};
