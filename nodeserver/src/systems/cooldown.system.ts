export const cooldownSystem = {
  isReady(lastUsedAt: number, cooldownMs: number, now = Date.now()) {
    return now - lastUsedAt >= cooldownMs;
  },
};
