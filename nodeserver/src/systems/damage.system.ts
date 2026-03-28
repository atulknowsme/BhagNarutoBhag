export const damageSystem = {
  applyDamage(baseDamage: number, mitigation = 0) {
    return Math.max(0, baseDamage - mitigation);
  },
};
