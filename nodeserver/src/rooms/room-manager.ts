type Position = {
  x: number;
  y: number;
};

type MatchMode = 'solo' | 'duo';
type TeamId = 'alpha' | 'bravo';

type RoomPlayer = {
  userId: string;
  teamId: TeamId;
  ready: boolean;
  position: Position;
  hp: number;
  maxHp: number;
  isAlive: boolean;
};

type Room = {
  id: string;
  players: RoomPlayer[];
  mode: MatchMode;
  status: 'assembling' | 'ready' | 'live' | 'finished';
  createdAt: string;
  winnerId: string | null;
  winningTeamId: TeamId | null;
};

const ARENA_WIDTH = 880;
const ARENA_HEIGHT = 460;
const PLAYER_SIZE = 48;
const PLAYER_MAX_HP = 100;
const ATTACK_RANGE = 92;
const ATTACK_DAMAGE = 25;
const SPAWN_POINTS: Record<MatchMode, Position[]> = {
  solo: [
    { x: 160, y: 210 },
    { x: 672, y: 210 },
  ],
  duo: [
    { x: 96, y: 120 },
    { x: 96, y: 300 },
    { x: 736, y: 120 },
    { x: 736, y: 300 },
  ],
};
const TEAM_ASSIGNMENTS: Record<MatchMode, TeamId[]> = {
  solo: ['alpha', 'bravo'],
  duo: ['alpha', 'alpha', 'bravo', 'bravo'],
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const distanceBetween = (first: Position, second: Position) => {
  const dx = first.x - second.x;
  const dy = first.y - second.y;
  return Math.sqrt(dx * dx + dy * dy);
};

const toRoomState = (room: Room) => ({
  id: room.id,
  mode: room.mode,
  status: room.status,
  createdAt: room.createdAt,
  winnerId: room.winnerId,
  winningTeamId: room.winningTeamId,
  playerIds: room.players.map((player) => player.userId),
  players: room.players,
  readyCount: room.players.filter((player) => player.ready).length,
  aliveCount: room.players.filter((player) => player.isAlive).length,
  aliveTeamCount: new Set(room.players.filter((player) => player.isAlive).map((player) => player.teamId)).size,
  arena: {
    width: ARENA_WIDTH,
    height: ARENA_HEIGHT,
    playerSize: PLAYER_SIZE,
    attackRange: ATTACK_RANGE,
  },
});

export const buildRoomManager = () => {
  const rooms = new Map<string, Room>();

  return {
    createRoom(playerIds: string[], mode: MatchMode) {
      const room: Room = {
        id: `room_${crypto.randomUUID()}`,
        players: playerIds.map((userId, index) => ({
          userId,
          teamId: TEAM_ASSIGNMENTS[mode][index] ?? 'alpha',
          ready: false,
          position: SPAWN_POINTS[mode][index] ?? { x: 420, y: 220 },
          hp: PLAYER_MAX_HP,
          maxHp: PLAYER_MAX_HP,
          isAlive: true,
        })),
        mode,
        status: 'assembling',
        createdAt: new Date().toISOString(),
        winnerId: null,
        winningTeamId: null,
      };

      rooms.set(room.id, room);
      return toRoomState(room);
    },
    getRoom(roomId: string) {
      const room = rooms.get(roomId);
      return room ? toRoomState(room) : null;
    },
    findRoomByPlayerId(playerId: string) {
      const room = Array.from(rooms.values()).find((entry) => entry.players.some((player) => player.userId === playerId));
      return room ? toRoomState(room) : null;
    },
    toggleReady(roomId: string, userId: string) {
      const room = rooms.get(roomId);
      if (!room) {
        return null;
      }

      const player = room.players.find((entry) => entry.userId === userId);
      if (!player || room.status === 'live' || room.status === 'finished') {
        return null;
      }

      player.ready = !player.ready;
      room.status = room.players.every((entry) => entry.ready) ? 'ready' : 'assembling';
      return toRoomState(room);
    },
    markRoomLive(roomId: string) {
      const room = rooms.get(roomId);
      if (!room) {
        return null;
      }

      room.status = 'live';
      return toRoomState(room);
    },
    movePlayer(roomId: string, userId: string, dx: number, dy: number) {
      const room = rooms.get(roomId);
      if (!room || room.status !== 'live') {
        return null;
      }

      const player = room.players.find((entry) => entry.userId === userId);
      if (!player || !player.isAlive) {
        return null;
      }

      player.position = {
        x: clamp(player.position.x + dx, 0, ARENA_WIDTH - PLAYER_SIZE),
        y: clamp(player.position.y + dy, 0, ARENA_HEIGHT - PLAYER_SIZE),
      };

      return toRoomState(room);
    },
    attack(roomId: string, userId: string) {
      const room = rooms.get(roomId);
      if (!room || room.status !== 'live') {
        return null;
      }

      const attacker = room.players.find((entry) => entry.userId === userId);
      if (!attacker || !attacker.isAlive) {
        return null;
      }

      const target = room.players.find(
        (entry) =>
          entry.userId !== userId &&
          entry.teamId !== attacker.teamId &&
          entry.isAlive &&
          distanceBetween(entry.position, attacker.position) <= ATTACK_RANGE,
      );

      if (!target) {
        return {
          room: toRoomState(room),
          hit: false,
          targetId: null,
        };
      }

      target.hp = Math.max(0, target.hp - ATTACK_DAMAGE);
      target.isAlive = target.hp > 0;

      const alivePlayers = room.players.filter((entry) => entry.isAlive);
      const aliveTeams = Array.from(new Set(alivePlayers.map((entry) => entry.teamId)));
      if (aliveTeams.length === 1) {
        room.status = 'finished';
        room.winningTeamId = aliveTeams[0];
        room.winnerId = alivePlayers[0]?.userId ?? null;
      }

      return {
        room: toRoomState(room),
        hit: true,
        targetId: target.userId,
      };
    },
    listRooms() {
      return Array.from(rooms.values()).map(toRoomState);
    },
  };
};
