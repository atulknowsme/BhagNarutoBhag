import { request } from './authApi';

export const matchmakingApi = {
  joinQueue(userId, mode) {
    return request('/matchmaking/queue/join', {
      method: 'POST',
      body: JSON.stringify({ userId, mode }),
    });
  },

  leaveQueue(userId, mode) {
    return request('/matchmaking/queue/leave', {
      method: 'POST',
      body: JSON.stringify({ userId, mode }),
    });
  },

  getQueueStatus(userId, mode) {
    const params = new URLSearchParams();

    if (userId) {
      params.set('userId', userId);
    }

    if (mode) {
      params.set('mode', mode);
    }

    const query = params.toString();
    return request(`/matchmaking/queue/status${query ? `?${query}` : ''}`);
  },
};
