import { request } from './authApi';

export const matchmakingApi = {
  joinQueue(userId) {
    return request('/matchmaking/queue/join', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  },

  leaveQueue(userId) {
    return request('/matchmaking/queue/leave', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  },

  getQueueStatus(userId) {
    const params = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return request(`/matchmaking/queue/status${params}`);
  },
};
