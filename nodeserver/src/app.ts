import cors from '@fastify/cors';
import Fastify from 'fastify';
import { Server as SocketIOServer } from 'socket.io';

import { env } from './config/env.js';
import { buildMatchmakingQueue } from './matchmaking/queue.js';
import { buildRoomManager } from './rooms/room-manager.js';
import { buildLogger } from './utils/logger.js';

export const buildApp = () => {
  const app = Fastify({
    loggerInstance: buildLogger(env.NODE_ENV, env.LOG_LEVEL),
  });

  void app.register(cors, {
    origin: env.CLIENT_ORIGIN,
    credentials: true,
  });

  const roomManager = buildRoomManager();
  const matchmakingQueue = buildMatchmakingQueue(roomManager);

  app.get('/health', async () => ({
    status: 'ok',
    service: 'bhagnarutobhag-nodeserver',
  }));

  app.addHook('onReady', async () => {
    const io = new SocketIOServer(app.server, {
      cors: {
        origin: env.CLIENT_ORIGIN,
        credentials: true,
      },
    });

    io.on('connection', (socket) => {
      app.log.info({ socketId: socket.id }, 'socket connected');

      socket.on('disconnect', () => {
        app.log.info({ socketId: socket.id }, 'socket disconnected');
      });
    });
  });

  app.log.debug(
    {
      roomManagerReady: typeof roomManager.createRoom === 'function',
      matchmakingQueueReady: typeof matchmakingQueue.enqueue === 'function',
    },
    'core services initialized',
  );

  return app;
};
