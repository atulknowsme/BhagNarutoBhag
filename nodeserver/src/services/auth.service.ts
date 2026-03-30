import { profilesRepository } from '../repositories/profiles.repository.js';
import { usersRepository } from '../repositories/users.repository.js';
import { otpService } from './otp.service.js';
import { HttpError } from '../utils/http-error.js';

const normalizeUsername = (username: string) => username.trim();
const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const authService = {
  async isUsernameAvailable(username: string) {
    return !(await usersRepository.isUsernameTaken(normalizeUsername(username)));
  },

  async requestOtp(input: { channel: 'email'; target: string }) {
    return otpService.sendOtp({
      channel: input.channel,
      target: normalizeEmail(input.target),
    });
  },

  async verifyOtpAndCreateAccount(input: {
    username: string;
    channel: 'email';
    target: string;
    otp: string;
  }) {
    const username = normalizeUsername(input.username);
    const target = normalizeEmail(input.target);
    const isUsernameTaken = await usersRepository.isUsernameTaken(username);
    const existingUser = await usersRepository.findByContact(input.channel, target);

    if (isUsernameTaken && (!existingUser || existingUser.username.toLowerCase() !== username.toLowerCase())) {
      throw new HttpError(409, 'Username is already taken');
    }

    const verification = await otpService.verifyOtp({
      channel: input.channel,
      target,
      otp: input.otp,
    });

    if (!verification.verified) {
      throw new HttpError(400, verification.reason ?? 'OTP verification failed');
    }

    const user = await usersRepository.upsertVerifiedUser({
      username,
      channel: input.channel,
      target,
    });

    await profilesRepository.createProfileAndWallet(user.id, user.username);
    const profile = await profilesRepository.getByUserId(user.id);

    return { user, profile };
  },
};
