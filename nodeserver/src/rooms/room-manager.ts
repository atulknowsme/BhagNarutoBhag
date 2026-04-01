type Room = {
  id: string;
  playerIds: string[];
  mode: string;
  createdAt: string;
};

export const buildRoomManager = () => {
  const rooms = new Map<string, Room>();

  return {
    createRoom(playerIds: string[], mode = '2v2') {
      const room: Room = {
        id: `room_${crypto.randomUUID()}`,
        playerIds,
        mode,
        createdAt: new Date().toISOString(),
      };

      rooms.set(room.id, room);
      return room;
    },
    getRoom(roomId: string) {
      return rooms.get(roomId) ?? null;
    },
    findRoomByPlayerId(playerId: string) {
      return Array.from(rooms.values()).find((room) => room.playerIds.includes(playerId)) ?? null;
    },
    listRooms() {
      return Array.from(rooms.values());
    },
  };
};
