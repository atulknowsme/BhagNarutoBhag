type RoomPlayer = {
  userId: string;
  ready: boolean;
};

type Room = {
  id: string;
  players: RoomPlayer[];
  mode: string;
  status: 'assembling' | 'ready';
  createdAt: string;
};

const toRoomState = (room: Room) => ({
  id: room.id,
  mode: room.mode,
  status: room.status,
  createdAt: room.createdAt,
  playerIds: room.players.map((player) => player.userId),
  players: room.players,
  readyCount: room.players.filter((player) => player.ready).length,
});

export const buildRoomManager = () => {
  const rooms = new Map<string, Room>();

  return {
    createRoom(playerIds: string[], mode = '2v2') {
      const room: Room = {
        id: `room_${crypto.randomUUID()}`,
        players: playerIds.map((userId) => ({ userId, ready: false })),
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
    listRooms() {
      return Array.from(rooms.values()).map(toRoomState);
    },
  };
};
