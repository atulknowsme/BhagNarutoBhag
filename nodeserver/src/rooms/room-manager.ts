type Position = {
  x: number;
  y: number;
};

type RoomPlayer = {
  userId: string;
  ready: boolean;
  position: Position;
};

type Room = {
  id: string;
  players: RoomPlayer[];
  mode: string;
  status: 'assembling' | 'ready';
  createdAt: string;
};

const ARENA_WIDTH = 880;
const ARENA_HEIGHT = 460;
const PLAYER_SIZE = 48;
const SPAWN_POINTS: Position[] = [
  { x: 96, y: 120 },
  { x: 96, y: 300 },
  { x: 736, y: 120 },
  { x: 736, y: 300 },
];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const toRoomState = (room: Room) => ({
  id: room.id,
  mode: room.mode,
  status: room.status,
  createdAt: room.createdAt,
  playerIds: room.players.map((player) => player.userId),
  players: room.players,
  readyCount: room.players.filter((player) => player.ready).length,
  arena: {
    width: ARENA_WIDTH,
    height: ARENA_HEIGHT,
    playerSize: PLAYER_SIZE,
  },
});

export const buildRoomManager = () => {
  const rooms = new Map<string, Room>();

  return {
    createRoom(playerIds: string[], mode = '2v2') {
      const room: Room = {
        id: `room_${crypto.randomUUID()}`,
        players: playerIds.map((userId, index) => ({
          userId,
          ready: false,
          position: SPAWN_POINTS[index] ?? { x: 420, y: 220 },
        })),
        mode,
        status: 'assembling',
        createdAt: new Date().toISOString(),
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
      if (!player) {
        return null;
      }

      player.ready = !player.ready;
      room.status = room.players.every((entry) => entry.ready) ? 'ready' : 'assembling';
      return toRoomState(room);
    },
    movePlayer(roomId: string, userId: string, dx: number, dy: number) {
      const room = rooms.get(roomId);
      if (!room) {
        return null;
      }

      const player = room.players.find((entry) => entry.userId === userId);
      if (!player) {
        return null;
      }

      player.position = {
        x: clamp(player.position.x + dx, 0, ARENA_WIDTH - PLAYER_SIZE),
        y: clamp(player.position.y + dy, 0, ARENA_HEIGHT - PLAYER_SIZE),
      };

      return toRoomState(room);
    },
    listRooms() {
      return Array.from(rooms.values()).map(toRoomState);
    },
  };
};
