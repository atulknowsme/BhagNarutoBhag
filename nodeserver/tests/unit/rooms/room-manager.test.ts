import { buildRoomManager } from '../../../src/rooms/room-manager.js';

describe('room manager', () => {
  it('creates solo rooms with two players on separate teams', () => {
    const manager = buildRoomManager();
    const room = manager.createRoom(['naruto', 'sasuke'], 'solo');

    expect(room.mode).toBe('solo');
    expect(room.playerIds).toEqual(['naruto', 'sasuke']);
    expect(room.players).toHaveLength(2);
    expect(room.players.map((player) => player.teamId)).toEqual(['alpha', 'bravo']);
    expect(room.status).toBe('assembling');
  });

  it('creates duo rooms with four players split into two teams', () => {
    const manager = buildRoomManager();
    const room = manager.createRoom(['naruto', 'sakura', 'sasuke', 'kakashi'], 'duo');

    expect(room.mode).toBe('duo');
    expect(room.players).toHaveLength(4);
    expect(room.players.map((player) => player.teamId)).toEqual(['alpha', 'alpha', 'bravo', 'bravo']);
  });

  it('moves from assembling to ready when every player toggles ready', () => {
    const manager = buildRoomManager();
    const room = manager.createRoom(['naruto', 'sasuke'], 'solo');

    expect(manager.toggleReady(room.id, 'naruto')?.status).toBe('assembling');
    const readyRoom = manager.toggleReady(room.id, 'sasuke');

    expect(readyRoom?.status).toBe('ready');
    expect(readyRoom?.readyCount).toBe(2);
  });

  it('only allows movement after the room is live', () => {
    const manager = buildRoomManager();
    const room = manager.createRoom(['naruto', 'sasuke'], 'solo');

    expect(manager.movePlayer(room.id, 'naruto', 10, 0)).toBeNull();

    manager.markRoomLive(room.id);
    const movedRoom = manager.movePlayer(room.id, 'naruto', 10, 0);

    expect(movedRoom?.players.find((player) => player.userId === 'naruto')?.position.x).toBe(170);
  });

  it('does not hit players on the same team', () => {
    const manager = buildRoomManager();
    const room = manager.createRoom(['naruto', 'sakura', 'sasuke', 'kakashi'], 'duo');
    manager.markRoomLive(room.id);
    manager.movePlayer(room.id, 'sakura', 0, -180);

    const result = manager.attack(room.id, 'naruto');

    expect(result?.hit).toBe(false);
    expect(result?.targetId).toBeNull();
  });

  it('damages enemies and finishes the match when one team remains', () => {
    const manager = buildRoomManager();
    const room = manager.createRoom(['naruto', 'sasuke'], 'solo');
    manager.markRoomLive(room.id);
    manager.movePlayer(room.id, 'sasuke', -512, 0);

    for (let index = 0; index < 4; index += 1) {
      manager.attack(room.id, 'naruto');
    }

    const finishedRoom = manager.getRoom(room.id);
    const defeatedPlayer = finishedRoom?.players.find((player) => player.userId === 'sasuke');

    expect(defeatedPlayer?.hp).toBe(0);
    expect(defeatedPlayer?.isAlive).toBe(false);
    expect(finishedRoom?.status).toBe('finished');
    expect(finishedRoom?.winnerId).toBe('naruto');
    expect(finishedRoom?.winningTeamId).toBe('alpha');
  });
});
