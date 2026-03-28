type Room = {
  id: string;
  playerIds: string[];
};

export const buildRoomManager = () => {
  const rooms = new Map<string, Room>();

  return {
    createRoom(roomId: string) {
      const room: Room = { id: roomId, playerIds: [] };
      rooms.set(roomId, room);
      return room;
    },
    getRoom(roomId: string) {
      return rooms.get(roomId) ?? null;
    },
    listRooms() {
      return Array.from(rooms.values());
    },
  };
};
