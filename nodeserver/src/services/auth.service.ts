import { env } from '../config/env.js';
import { profilesRepository } from '../repositories/profiles.repository.js';
import { usersRepository } from '../repositories/users.repository.js';
import { HttpError } from '../utils/http-error.js';
import { createSessionToken } from '../utils/session-token.js';
import { otpService } from './otp.service.js';

const normalizeUsername = (username: string) => username.trim();
const normalizeEmail = (email: string) => email.trim().toLowerCase();

const buildSession = (user: { id: string; username: string }) =>
  createSessionToken({ userId: user.id, username: user.username }, env.SESSION_SECRET, env.SESSION_TTL_SECONDS);

export const authService = {
  async isUsernameAvailable(username: string) {
    return !(await usersRepository.isUsernameTaken(normalizeUsername(username)));
  },

  async requestOtp(input: { mode: 'signin' | 'signup'; channel: 'email'; target: string }) {
    const target = normalizeEmail(input.target);
    const existingUser = await usersRepository.findByContact(input.channel, target);

    if (input.mode === 'signin' && !existingUser) {
      throw new HttpError(404, 'No account exists for this email. Sign up first.');
    }

    if (input.mode === 'signup' && existingUser) {
      throw new HttpError(409, 'This email is already registered. Sign in instead.');
    }

    return otpService.sendOtp({
      channel: input.channel,
      target,
    });
  },

  async verifyOtp(input: {
    mode: 'signin' | 'signup';
    username?: string;
    channel: 'email';
    target: string;
    otp: string;
  }) {
    const target = normalizeEmail(input.target);
    const existingUser = await usersRepository.findByContact(input.channel, target);

    const verification = await otpService.verifyOtp({
      channel: input.channel,
      target,
      otp: input.otp,
    });

    if (!verification.verified) {
      throw new HttpError(400, verification.reason ?? 'OTP verification failed');
    }

    if (input.mode === 'signin') {
      if (!existingUser) {
        throw new HttpError(404, 'No account exists for this email. Sign up first.');
      }

      const profile = await profilesRepository.getByUserId(existingUser.id);
      const session = buildSession(existingUser);
      return { user: existingUser, profile, session };
    }

    const username = normalizeUsername(input.username ?? '');
    if (!username) {
      throw new HttpError(400, 'Username is required for sign up');
    }

    if (existingUser) {
      throw new HttpError(409, 'This email is already registered. Sign in instead.');
    }

    const isUsernameTaken = await usersRepository.isUsernameTaken(username);
    if (isUsernameTaken) {
      throw new HttpError(409, 'Username is already taken');
    }

    const user = await usersRepository.upsertVerifiedUser({
      username,
      channel: input.channel,
      target,
    });

    await profilesRepository.createProfileAndWallet(user.id, user.username);
    const profile = await profilesRepository.getByUserId(user.id);
    const session = buildSession(user);

    return { user, profile, session };
  },
};
