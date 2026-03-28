export const matchEngine = {
  startMatch(roomId: string) {
    return { roomId, state: 'running' as const };
  },
};
