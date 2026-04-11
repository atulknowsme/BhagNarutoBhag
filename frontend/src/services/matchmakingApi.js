import { request } from './authApi';

export const matchmakingApi = {
  joinQueue(mode) {
    return request('/matchmaking/queue/join', {
      method: 'POST',
      body: JSON.stringify({ mode }),
    });
  },

  leaveQueue(mode) {
    return request('/matchmaking/queue/leave', {
      method: 'POST',
      body: JSON.stringify({ mode }),
    });
  },

  getQueueStatus(mode) {
    const params = new URLSearchParams();

    if (mode) {
      params.set('mode', mode);
    }

    const query = params.toString();
    return request(`/matchmaking/queue/status${query ? `?${query}` : ''}`);
  },
};
