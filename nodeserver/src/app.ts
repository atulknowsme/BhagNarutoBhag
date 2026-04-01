import { createServer } from 'node:http';

import cors from 'cors';
import express from 'express';
import { Server as SocketIOServer } from 'socket.io';
import { z } from 'zod';

import { env } from './config/env.js';
import { redis } from './config/redis.js';
import { runMigrations } from './db/migrate.js';
import { buildMatchmakingQueue } from './matchmaking/queue.js';
import { buildRoomManager } from './rooms/room-manager.js';
import { authService } from './services/auth.service.js';
import { profileService } from './services/profile.service.js';
import { HttpError } from './utils/http-error.js';
import { buildLogger } from './utils/logger.js';

const usernameSchema = z.object({
  username: z.string().trim().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
});

const requestOtpSchema = z.object({
  channel: z.literal('email'),
  target: z.string().trim().email(),
});

const verifyOtpSchema = z.object({
  username: z.string().trim().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
  channel: z.literal('email'),
  target: z.string().trim().email(),
  otp: z.string().trim().length(6),
});

const profileParamsSchema = z.object({
  userId: z.uuid(),
});

const queueJoinSchema = z.object({
  userId: z.uuid(),
});

const queueStatusQuerySchema = z.object({
  userId: z.string().uuid().optional(),
});

export const buildApp = () => {
  const logger = buildLogger(env.NODE_ENV, env.LOG_LEVEL);
  const app = express();
  const server = createServer(app);
  const io = new SocketIOServer(server, {
    cors: {
      origin: env.CLIENT_ORIGIN,
      credentials: true,
    },
  });

  const roomManager = buildRoomManager();
  const matchmakingQueue = buildMatchmakingQueue(roomManager);

  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      credentials: true,
    }),
  );
  app.use(express.json());

  app.get('/health', async (_request, response) => {
    response.json({
      status: 'ok',
      service: 'bhagnarutobhag-nodeserver',
      redis: redis.isReady ? 'ready' : 'disconnected',
    });
  });

  app.post('/auth/username/check', async (request, response) => {
    const parsed = usernameSchema.safeParse(request.body);
    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid username payload' });
    }

    const available = await authService.isUsernameAvailable(parsed.data.username);
    return response.json({ available });
  });

  app.post('/auth/request-otp', async (request, response) => {
    const parsed = requestOtpSchema.safeParse(request.body);
    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid OTP request payload' });
    }

    try {
      const result = await authService.requestOtp(parsed.data);
      return response.status(201).json(result);
    } catch (error) {
      logger.error({ error }, 'otp request failed');
      const statusCode = error instanceof HttpError ? error.statusCode : 500;
      return response.status(statusCode).json({ error: error instanceof Error ? error.message : 'OTP request failed' });
    }
  });

  app.post('/auth/verify-otp', async (request, response) => {
    const parsed = verifyOtpSchema.safeParse(request.body);
    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid OTP verification payload' });
    }

    try {
      const result = await authService.verifyOtpAndCreateAccount(parsed.data);
      return response.status(201).json(result);
    } catch (error) {
      logger.warn({ error }, 'otp verification failed');
      const statusCode = error instanceof HttpError ? error.statusCode : 400;
      return response.status(statusCode).json({ error: error instanceof Error ? error.message : 'OTP verification failed' });
    }
  });

  app.get('/profile/:userId', async (request, response) => {
    const parsed = profileParamsSchema.safeParse(request.params);
    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid profile request' });
    }

    const profile = await profileService.getProfile(parsed.data.userId);

    if (!profile) {
      return response.status(404).json({ error: 'Profile not found' });
    }

    return response.json(profile);
  });

  app.post('/matchmaking/queue/join', async (request, response) => {
    const parsed = queueJoinSchema.safeParse(request.body);
    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid queue join payload' });
    }

    try {
      const result = await matchmakingQueue.enqueue(parsed.data.userId);
      return response.status(200).json(result);
    } catch (error) {
      logger.error({ error }, 'queue join failed');
      return response.status(500).json({ error: 'Failed to join queue' });
    }
  });

  app.post('/matchmaking/queue/leave', async (request, response) => {
    const parsed = queueJoinSchema.safeParse(request.body);
    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid queue leave payload' });
    }

    try {
      const result = await matchmakingQueue.leave(parsed.data.userId);
      return response.status(200).json(result);
    } catch (error) {
      logger.error({ error }, 'queue leave failed');
      return response.status(500).json({ error: 'Failed to leave queue' });
    }
  });

  app.get('/matchmaking/queue/status', async (request, response) => {
    const parsed = queueStatusQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid queue status query' });
    }

    try {
      const result = await matchmakingQueue.getStatus(parsed.data.userId);
      return response.json(result);
    } catch (error) {
      logger.error({ error }, 'queue status failed');
      return response.status(500).json({ error: 'Failed to fetch queue status' });
    }
  });

  app.get('/rooms', async (_request, response) => {
    return response.json({ rooms: roomManager.listRooms() });
  });

  io.on('connection', (socket) => {
    logger.info({ socketId: socket.id }, 'socket connected');

    socket.on('disconnect', () => {
      logger.info({ socketId: socket.id }, 'socket disconnected');
    });
  });

  logger.debug(
    {
      roomManagerReady: typeof roomManager.createRoom === 'function',
      matchmakingQueueReady: typeof matchmakingQueue.enqueue === 'function',
    },
    'core services initialized',
  );

  const prepare = async () => {
    if (!redis.isOpen) {
      await redis.connect();
      logger.info('redis connected');
    }

    await runMigrations();
    logger.info('database migrations completed');
  };

  return { app, server, io, logger, prepare };
};
