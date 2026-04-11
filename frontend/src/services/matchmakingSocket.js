import { io } from 'socket.io-client';

import { API_BASE_URL } from './authApi';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? API_BASE_URL;

export const createMatchmakingSocket = (token) =>
  io(SOCKET_URL, {
    transports: ['websocket', 'polling'],
    autoConnect: true,
    auth: {
      token,
    },
  });
