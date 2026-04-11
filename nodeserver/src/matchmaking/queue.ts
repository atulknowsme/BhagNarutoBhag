import { redis } from '../config/redis.js';

type RoomManager = ReturnType<typeof import('../rooms/room-manager.js').buildRoomManager>;

const PLAYER_QUEUE_PREFIX = 'matchmaking:player:';
const MATCH_CONFIG = {
  solo: {
    queueKey: 'matchmaking:queue:solo',
    matchSize: 2,
  },
  duo: {
    queueKey: 'matchmaking:queue:duo',
    matchSize: 4,
  },
} as const;

type MatchMode = keyof typeof MATCH_CONFIG;

const buildPlayerKey = (playerId: string) => `${PLAYER_QUEUE_PREFIX}${playerId}`;

const popPlayersForMatch = async (mode: MatchMode) => {
  const playerIds: string[] = [];
  const { matchSize, queueKey } = MATCH_CONFIG[mode];

  for (let index = 0; index < matchSize; index += 1) {
    const playerId = await redis.lPop(queueKey);

    if (!playerId) {
      break;
    }

    playerIds.push(playerId);
  }

  return playerIds;
};

export const buildMatchmakingQueue = (roomManager: RoomManager) => {
  const findQueuedMode = async (playerId: string) => {
    const playerKey = buildPlayerKey(playerId);
    const storedMode = await redis.hGet(playerKey, 'mode');
    return storedMode && storedMode in MATCH_CONFIG ? (storedMode as MatchMode) : null;
  };

  const getQueueSize = (mode: MatchMode) => redis.lLen(MATCH_CONFIG[mode].queueKey);

  return {
    async listQueuedPlayerIds(mode?: MatchMode) {
      if (mode) {
        return redis.lRange(MATCH_CONFIG[mode].queueKey, 0, -1);
      }

      const [soloQueued, duoQueued] = await Promise.all([
        redis.lRange(MATCH_CONFIG.solo.queueKey, 0, -1),
        redis.lRange(MATCH_CONFIG.duo.queueKey, 0, -1),
      ]);

      return [...soloQueued, ...duoQueued];
    },

    async enqueue(playerId: string, mode: MatchMode) {
      const playerKey = buildPlayerKey(playerId);
      const existingMode = await findQueuedMode(playerId);

      if (existingMode) {
        return {
          status: 'already-queued' as const,
          room: roomManager.findRoomByPlayerId(playerId),
          queueSize: await getQueueSize(existingMode),
          mode: existingMode,
        };
      }

      const { matchSize, queueKey } = MATCH_CONFIG[mode];
      const now = new Date().toISOString();
      await redis.multi().rPush(queueKey, playerId).hSet(playerKey, { joinedAt: now, mode }).exec();

      const queueSize = await getQueueSize(mode);
      if (queueSize < matchSize) {
        return {
          status: 'queued' as const,
          room: null,
          queueSize,
          mode,
        };
      }

      const playerIds = await popPlayersForMatch(mode);

      if (playerIds.length < matchSize) {
        if (playerIds.length > 0) {
          await redis.lPush(queueKey, [...playerIds].reverse());
        }

        return {
          status: 'queued' as const,
          room: null,
          queueSize: await getQueueSize(mode),
          mode,
        };
      }

      await Promise.all(playerIds.map((queuedPlayerId) => redis.del(buildPlayerKey(queuedPlayerId))));
      const room = roomManager.createRoom(playerIds, mode);

      return {
        status: 'matched' as const,
        room,
        queueSize: await getQueueSize(mode),
        mode,
      };
    },

    async leave(playerId: string, mode?: MatchMode) {
      const activeMode = mode ?? (await findQueuedMode(playerId));

      if (!activeMode) {
        return {
          removed: false,
          queueSize: 0,
          mode: null,
        };
      }

      const removed = await redis.lRem(MATCH_CONFIG[activeMode].queueKey, 0, playerId);
      await redis.del(buildPlayerKey(playerId));

      return {
        removed: removed > 0,
        queueSize: await getQueueSize(activeMode),
        mode: activeMode,
      };
    },

    async getStatus(playerId?: string, mode?: MatchMode) {
      if (!playerId) {
        const activeMode = mode ?? 'duo';
        return {
          queued: false,
          queueSize: await getQueueSize(activeMode),
          room: null,
          mode: activeMode,
        };
      }

      const room = roomManager.findRoomByPlayerId(playerId);
      if (room) {
        return {
          queued: false,
          queueSize: 0,
          room,
          mode: room.mode,
        };
      }

      const activeMode = mode ?? (await findQueuedMode(playerId));
      if (!activeMode) {
        return {
          queued: false,
          queueSize: 0,
          room: null,
          mode: null,
        };
      }

      return {
        queued: true,
        queueSize: await getQueueSize(activeMode),
        room: null,
        mode: activeMode,
      };
    },
  };
};
