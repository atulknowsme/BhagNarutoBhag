import { redis } from '../config/redis.js';

type RoomManager = ReturnType<typeof import('../rooms/room-manager.js').buildRoomManager>;

const QUEUE_KEY = 'matchmaking:queue:2v2';
const PLAYER_QUEUE_PREFIX = 'matchmaking:player:';
const MATCH_SIZE = 4;

const buildPlayerKey = (playerId: string) => `${PLAYER_QUEUE_PREFIX}${playerId}`;

const popPlayersForMatch = async () => {
  const playerIds: string[] = [];

  for (let index = 0; index < MATCH_SIZE; index += 1) {
    const playerId = await redis.lPop(QUEUE_KEY);

    if (!playerId) {
      break;
    }

    playerIds.push(playerId);
  }

  return playerIds;
};

export const buildMatchmakingQueue = (roomManager: RoomManager) => {
  return {
    async listQueuedPlayerIds() {
      return redis.lRange(QUEUE_KEY, 0, -1);
    },

    async enqueue(playerId: string) {
      const playerKey = buildPlayerKey(playerId);
      const alreadyQueued = await redis.exists(playerKey);

      if (alreadyQueued) {
        return {
          status: 'already-queued' as const,
          room: roomManager.findRoomByPlayerId(playerId),
          queueSize: await redis.lLen(QUEUE_KEY),
        };
      }

      const now = new Date().toISOString();
      await redis.multi().rPush(QUEUE_KEY, playerId).hSet(playerKey, { joinedAt: now }).exec();

      const queueSize = await redis.lLen(QUEUE_KEY);
      if (queueSize < MATCH_SIZE) {
        return {
          status: 'queued' as const,
          room: null,
          queueSize,
        };
      }

      const playerIds = await popPlayersForMatch();

      if (playerIds.length < MATCH_SIZE) {
        if (playerIds.length > 0) {
          await redis.lPush(QUEUE_KEY, [...playerIds].reverse());
        }

        return {
          status: 'queued' as const,
          room: null,
          queueSize: await redis.lLen(QUEUE_KEY),
        };
      }

      await Promise.all(playerIds.map((queuedPlayerId) => redis.del(buildPlayerKey(queuedPlayerId))));
      const room = roomManager.createRoom(playerIds, '2v2');

      return {
        status: 'matched' as const,
        room,
        queueSize: await redis.lLen(QUEUE_KEY),
      };
    },

    async leave(playerId: string) {
      const removed = await redis.lRem(QUEUE_KEY, 0, playerId);
      await redis.del(buildPlayerKey(playerId));

      return {
        removed: removed > 0,
        queueSize: await redis.lLen(QUEUE_KEY),
      };
    },

    async getStatus(playerId?: string) {
      const queueSize = await redis.lLen(QUEUE_KEY);

      if (!playerId) {
        return {
          queued: false,
          queueSize,
          room: null,
        };
      }

      return {
        queued: (await redis.exists(buildPlayerKey(playerId))) === 1,
        queueSize,
        room: roomManager.findRoomByPlayerId(playerId),
      };
    },
  };
};
