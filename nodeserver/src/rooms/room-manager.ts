import { createId } from '../utils/ids.js';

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
        id: `room_${createId()}`,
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
    listRooms() {
      return Array.from(rooms.values());
    },
  };
};
