import { currenciesRepository } from '../repositories/currencies.repository.js';

export const currencyService = {
  async getWallet(userId: string) {
    return currenciesRepository.getWallet(userId);
  },
};
