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
import { verifySessionToken } from './utils/session-token.js';

const matchModeSchema = z.enum(['solo', 'duo']);

const usernameSchema = z.object({
  username: z.string().trim().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
});

const requestOtpSchema = z.object({
  mode: z.enum(['signin', 'signup']),
  channel: z.literal('email'),
  target: z.string().trim().email(),
});

const verifyOtpSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('signin'),
    channel: z.literal('email'),
    target: z.string().trim().email(),
    otp: z.string().trim().length(6),
  }),
  z.object({
    mode: z.literal('signup'),
    username: z.string().trim().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
    channel: z.literal('email'),
    target: z.string().trim().email(),
    otp: z.string().trim().length(6),
  }),
]);

const queueJoinSchema = z.object({
  mode: matchModeSchema,
});

const queueLeaveSchema = z.object({
  mode: matchModeSchema.optional(),
});

const queueStatusQuerySchema = z.object({
  mode: matchModeSchema.optional(),
});

const roomSubscribeSchema = z.object({
  roomId: z.string().min(1),
});

const roomSocketSchema = z.object({
  roomId: z.string().min(1),
});

const roomMoveSchema = roomSocketSchema.extend({
  dx: z.number().int().min(-24).max(24),
  dy: z.number().int().min(-24).max(24),
});

const getUserRoom = (userId: string) => `user:${userId}`;
const getMatchRoom = (roomId: string) => `match:${roomId}`;

const getBearerToken = (authorization?: string) => {
  if (!authorization?.startsWith('Bearer ')) {
    return null;
  }

  return authorization.slice('Bearer '.length).trim();
};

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

  const authenticateRequest = (request: express.Request, response: express.Response) => {
    const token = getBearerToken(request.headers.authorization);
    if (!token) {
      response.status(401).json({ error: 'Missing session token' });
      return null;
    }

    const session = verifySessionToken(token, env.SESSION_SECRET);
    if (!session) {
      response.status(401).json({ error: 'Invalid or expired session token' });
      return null;
    }

    return session;
  };

  const emitQueueSnapshot = async (userId: string, mode?: 'solo' | 'duo') => {
    const status = await matchmakingQueue.getStatus(userId, mode);
    io.to(getUserRoom(userId)).emit('matchmaking:queue-status', status);
    return status;
  };

  const emitSnapshotsForQueuedPlayers = async () => {
    const queuedPlayerIds = await matchmakingQueue.listQueuedPlayerIds();
    await Promise.all(queuedPlayerIds.map((playerId) => emitQueueSnapshot(playerId)));
  };

  const emitRoomState = (roomId: string) => {
    const room = roomManager.getRoom(roomId);
    if (!room) {
      return null;
    }

    io.to(getMatchRoom(roomId)).emit('room:state', room);
    if (room.status === 'ready') {
      io.to(getMatchRoom(roomId)).emit('room:all-ready', room);
    }
    if (room.status === 'finished') {
      io.to(getMatchRoom(roomId)).emit('room:match-ended', room);
    }
    return room;
  };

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
      const result = await authService.verifyOtp(parsed.data);
      return response.status(201).json(result);
    } catch (error) {
      logger.warn({ error }, 'otp verification failed');
      const statusCode = error instanceof HttpError ? error.statusCode : 400;
      return response.status(statusCode).json({ error: error instanceof Error ? error.message : 'OTP verification failed' });
    }
  });

  app.get('/auth/session', async (request, response) => {
    const session = authenticateRequest(request, response);
    if (!session) {
      return;
    }

    return response.json({
      userId: session.sub,
      username: session.username,
      expiresAt: new Date(session.exp * 1000).toISOString(),
    });
  });

  app.get('/profile/me', async (request, response) => {
    const session = authenticateRequest(request, response);
    if (!session) {
      return;
    }

    const profile = await profileService.getProfile(session.sub);

    if (!profile) {
      return response.status(404).json({ error: 'Profile not found' });
    }

    return response.json(profile);
  });

  app.post('/matchmaking/queue/join', async (request, response) => {
    const session = authenticateRequest(request, response);
    if (!session) {
      return;
    }

    const parsed = queueJoinSchema.safeParse(request.body);
    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid queue join payload' });
    }

    try {
      const result = await matchmakingQueue.enqueue(session.sub, parsed.data.mode);
      await emitQueueSnapshot(session.sub, parsed.data.mode);
      await emitSnapshotsForQueuedPlayers();

      if (result.room) {
        await Promise.all(
          result.room.playerIds.map(async (playerId) => {
            const status = await emitQueueSnapshot(playerId, result.mode);
            io.to(getUserRoom(playerId)).emit('matchmaking:room-ready', {
              ...status,
              room: result.room,
            });
          }),
        );
      }

      return response.status(200).json(result);
    } catch (error) {
      logger.error({ error, userId: session.sub }, 'queue join failed');
      return response.status(500).json({ error: 'Failed to join queue' });
    }
  });

  app.post('/matchmaking/queue/leave', async (request, response) => {
    const session = authenticateRequest(request, response);
    if (!session) {
      return;
    }

    const parsed = queueLeaveSchema.safeParse(request.body);
    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid queue leave payload' });
    }

    try {
      const result = await matchmakingQueue.leave(session.sub, parsed.data.mode);
      await emitQueueSnapshot(session.sub, parsed.data.mode);
      await emitSnapshotsForQueuedPlayers();
      return response.status(200).json(result);
    } catch (error) {
      logger.error({ error, userId: session.sub }, 'queue leave failed');
      return response.status(500).json({ error: 'Failed to leave queue' });
    }
  });

  app.get('/matchmaking/queue/status', async (request, response) => {
    const session = authenticateRequest(request, response);
    if (!session) {
      return;
    }

    const parsed = queueStatusQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return response.status(400).json({ error: 'Invalid queue status query' });
    }

    try {
      const result = await matchmakingQueue.getStatus(session.sub, parsed.data.mode);
      return response.json(result);
    } catch (error) {
      logger.error({ error, userId: session.sub }, 'queue status failed');
      return response.status(500).json({ error: 'Failed to fetch queue status' });
    }
  });

  app.get('/rooms', async (request, response) => {
    const session = authenticateRequest(request, response);
    if (!session) {
      return;
    }

    logger.debug({ userId: session.sub }, 'rooms requested');
    return response.json({ rooms: roomManager.listRooms() });
  });

  io.use((socket, next) => {
    const authToken = typeof socket.handshake.auth?.token === 'string' ? socket.handshake.auth.token : null;
    const headerToken = typeof socket.handshake.headers.authorization === 'string'
      ? getBearerToken(socket.handshake.headers.authorization)
      : null;
    const token = authToken ?? headerToken;

    if (!token) {
      next(new Error('Missing session token'));
      return;
    }

    const session = verifySessionToken(token, env.SESSION_SECRET);
    if (!session) {
      next(new Error('Invalid or expired session token'));
      return;
    }

    socket.data.session = session;
    next();
  });

  io.on('connection', async (socket) => {
    const session = socket.data.session as { sub: string; username: string };
    const userId = session.sub;

    logger.info({ socketId: socket.id, userId }, 'socket connected');
    await socket.join(getUserRoom(userId));

    const status = await matchmakingQueue.getStatus(userId);
    socket.emit('matchmaking:queue-status', status);

    if (status.room) {
      socket.emit('matchmaking:room-ready', status);
    }

    socket.on('room:subscribe', async (payload) => {
      const parsed = roomSubscribeSchema.safeParse(payload);
      if (!parsed.success) {
        socket.emit('room:error', { error: 'Invalid room subscribe payload' });
        return;
      }

      const room = roomManager.getRoom(parsed.data.roomId);
      if (!room || !room.playerIds.includes(userId)) {
        socket.emit('room:error', { error: 'Room not found for this user' });
        return;
      }

      await socket.join(getMatchRoom(parsed.data.roomId));
      socket.emit('room:state', room);
    });

    socket.on('room:toggle-ready', async (payload) => {
      const parsed = roomSocketSchema.safeParse(payload);
      if (!parsed.success) {
        socket.emit('room:error', { error: 'Invalid room ready payload' });
        return;
      }

      const room = roomManager.toggleReady(parsed.data.roomId, userId);
      if (!room) {
        socket.emit('room:error', { error: 'Failed to update room readiness' });
        return;
      }

      emitRoomState(parsed.data.roomId);
    });

    socket.on('room:move', async (payload) => {
      const parsed = roomMoveSchema.safeParse(payload);
      if (!parsed.success) {
        socket.emit('room:error', { error: 'Invalid room move payload' });
        return;
      }

      const room = roomManager.movePlayer(parsed.data.roomId, userId, parsed.data.dx, parsed.data.dy);
      if (!room) {
        socket.emit('room:error', { error: 'Failed to move player in room' });
        return;
      }

      io.to(getMatchRoom(parsed.data.roomId)).emit('room:state', room);
    });

    socket.on('room:attack', async (payload) => {
      const parsed = roomSocketSchema.safeParse(payload);
      if (!parsed.success) {
        socket.emit('room:error', { error: 'Invalid room attack payload' });
        return;
      }

      const attackResult = roomManager.attack(parsed.data.roomId, userId);
      if (!attackResult) {
        socket.emit('room:error', { error: 'Failed to resolve attack in room' });
        return;
      }

      io.to(getMatchRoom(parsed.data.roomId)).emit('room:attack-result', {
        attackerId: userId,
        hit: attackResult.hit,
        targetId: attackResult.targetId,
      });
      emitRoomState(parsed.data.roomId);
    });

    socket.on('room:start-live', async (payload) => {
      const parsed = roomSocketSchema.safeParse(payload);
      if (!parsed.success) {
        socket.emit('room:error', { error: 'Invalid room live payload' });
        return;
      }

      const room = roomManager.markRoomLive(parsed.data.roomId);
      if (!room) {
        socket.emit('room:error', { error: 'Failed to mark room live' });
        return;
      }

      emitRoomState(parsed.data.roomId);
    });

    socket.on('disconnect', () => {
      logger.info({ socketId: socket.id, userId }, 'socket disconnected');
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
