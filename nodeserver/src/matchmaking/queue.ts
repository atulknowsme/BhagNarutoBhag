type RoomManager = ReturnType<typeof import('../rooms/room-manager.js').buildRoomManager>;

export const buildMatchmakingQueue = (roomManager: RoomManager) => {
  const queuedPlayers: string[] = [];

  return {
    enqueue(playerId: string) {
      queuedPlayers.push(playerId);
      if (queuedPlayers.length >= 4) {
        const roomId = `room_${Date.now()}`;
        const room = roomManager.createRoom(roomId);
        room.playerIds.push(...queuedPlayers.splice(0, 4));
        return room;
      }

      return null;
    },
    getQueueSize() {
      return queuedPlayers.length;
    },
  };
};
