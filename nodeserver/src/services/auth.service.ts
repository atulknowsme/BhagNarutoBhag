import { usersRepository } from '../repositories/users.repository.js';

export const authService = {
  async isUsernameAvailable(username: string) {
    return !(await usersRepository.isUsernameTaken(username));
  },
};
