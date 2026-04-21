import { jest } from '@jest/globals';

import { buildMatchmakingQueue } from '../../../src/matchmaking/queue.js';

type QueueKey = 'matchmaking:queue:solo' | 'matchmaking:queue:duo';
type MatchMode = 'solo' | 'duo';

const buildMockRedis = () => {
  const lists = new Map<string, string[]>();
  const hashes = new Map<string, Record<string, string>>();

  const getList = (key: string) => {
    const list = lists.get(key) ?? [];
    lists.set(key, list);
    return list;
  };

  return {
    lPop: jest.fn(async (key: QueueKey) => getList(key).shift() ?? null),
    lPush: jest.fn(async (key: QueueKey, values: string[] | string) => {
      const list = getList(key);
      const normalizedValues = Array.isArray(values) ? values : [values];
      list.unshift(...normalizedValues);
      return list.length;
    }),
    rPush: jest.fn(async (key: QueueKey, value: string) => {
      const list = getList(key);
      list.push(value);
      return list.length;
    }),
    lLen: jest.fn(async (key: QueueKey) => getList(key).length),
    lRange: jest.fn(async (key: QueueKey) => [...getList(key)]),
    lRem: jest.fn(async (key: QueueKey, _count: number, value: string) => {
      const list = getList(key);
      const originalLength = list.length;
      lists.set(
        key,
        list.filter((entry) => entry !== value),
      );
      return originalLength - getList(key).length;
    }),
    hGet: jest.fn(async (key: string, field: string) => hashes.get(key)?.[field] ?? null),
    del: jest.fn(async (key: string) => {
      hashes.delete(key);
      return 1;
    }),
    multi: jest.fn(() => {
      const operations: Array<() => Promise<unknown>> = [];
      return {
        rPush(key: QueueKey, value: string) {
          operations.push(async () => {
            const list = getList(key);
            list.push(value);
            return list.length;
          });
          return this;
        },
        hSet(key: string, value: Record<string, string>) {
          operations.push(async () => {
            hashes.set(key, { ...(hashes.get(key) ?? {}), ...value });
            return 1;
          });
          return this;
        },
        async exec() {
          return Promise.all(operations.map((operation) => operation()));
        },
      };
    }),
  };
};

const buildMockRoomManager = () => ({
  createRoom: jest.fn((playerIds: string[], mode: MatchMode) => ({
    id: `room-${mode}`,
    mode,
    playerIds,
  })),
  findRoomByPlayerId: jest.fn(() => null),
});

describe('matchmaking queue', () => {
  it('matches solo players when two users join the solo queue', async () => {
    const redis = buildMockRedis();
    const roomManager = buildMockRoomManager();
    const queue = buildMatchmakingQueue(roomManager as never, redis as never);

    await expect(queue.enqueue('player-1', 'solo')).resolves.toMatchObject({
      status: 'queued',
      queueSize: 1,
      mode: 'solo',
    });

    await expect(queue.enqueue('player-2', 'solo')).resolves.toMatchObject({
      status: 'matched',
      queueSize: 0,
      mode: 'solo',
      room: {
        mode: 'solo',
        playerIds: ['player-1', 'player-2'],
      },
    });
    expect(roomManager.createRoom).toHaveBeenCalledWith(['player-1', 'player-2'], 'solo');
  });

  it('matches duo players only after four users join the duo queue', async () => {
    const redis = buildMockRedis();
    const roomManager = buildMockRoomManager();
    const queue = buildMatchmakingQueue(roomManager as never, redis as never);

    await queue.enqueue('player-1', 'duo');
    await queue.enqueue('player-2', 'duo');
    await queue.enqueue('player-3', 'duo');
    const result = await queue.enqueue('player-4', 'duo');

    expect(result).toMatchObject({
      status: 'matched',
      mode: 'duo',
      room: {
        playerIds: ['player-1', 'player-2', 'player-3', 'player-4'],
      },
    });
    expect(roomManager.createRoom).toHaveBeenCalledWith(['player-1', 'player-2', 'player-3', 'player-4'], 'duo');
  });

  it('keeps solo and duo queues separate', async () => {
    const redis = buildMockRedis();
    const roomManager = buildMockRoomManager();
    const queue = buildMatchmakingQueue(roomManager as never, redis as never);

    await queue.enqueue('solo-player', 'solo');
    await queue.enqueue('duo-player', 'duo');

    await expect(queue.getStatus('solo-player')).resolves.toMatchObject({
      queued: true,
      queueSize: 1,
      mode: 'solo',
    });
    await expect(queue.getStatus('duo-player')).resolves.toMatchObject({
      queued: true,
      queueSize: 1,
      mode: 'duo',
    });
  });

  it('leaves only the active queue for a player', async () => {
    const redis = buildMockRedis();
    const roomManager = buildMockRoomManager();
    const queue = buildMatchmakingQueue(roomManager as never, redis as never);

    await queue.enqueue('player-1', 'solo');
    await queue.enqueue('player-2', 'duo');

    await expect(queue.leave('player-1')).resolves.toMatchObject({
      removed: true,
      queueSize: 0,
      mode: 'solo',
    });
    await expect(queue.getStatus('player-2')).resolves.toMatchObject({
      queued: true,
      queueSize: 1,
      mode: 'duo',
    });
  });

  it('returns room status when a player is already matched', async () => {
    const redis = buildMockRedis();
    const room = { id: 'room-solo', mode: 'solo', playerIds: ['player-1', 'player-2'] };
    const roomManager = {
      createRoom: jest.fn(),
      findRoomByPlayerId: jest.fn(() => room),
    };
    const queue = buildMatchmakingQueue(roomManager as never, redis as never);

    await expect(queue.getStatus('player-1')).resolves.toEqual({
      queued: false,
      queueSize: 0,
      room,
      mode: 'solo',
    });
  });
});
