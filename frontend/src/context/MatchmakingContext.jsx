import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { matchmakingApi } from '../services/matchmakingApi';
import { createMatchmakingSocket } from '../services/matchmakingSocket';
import { useAuthSession } from './AuthSessionContext';

const MatchmakingContext = createContext(null);

const initialQueueState = {
  queued: false,
  queueSize: 0,
  room: null,
  mode: 'duo',
};

export function MatchmakingProvider({ children }) {
  const { profile } = useAuthSession();
  const socketRef = useRef(null);
  const subscribedRoomRef = useRef(null);
  const [selectedMode, setSelectedMode] = useState('duo');
  const [queueState, setQueueState] = useState(initialQueueState);
  const [roomState, setRoomState] = useState(null);
  const [activeMatch, setActiveMatch] = useState(null);
  const [lastAttackResult, setLastAttackResult] = useState(null);
  const [queueFeedback, setQueueFeedback] = useState('');
  const [queueError, setQueueError] = useState('');
  const [queueLoading, setQueueLoading] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  useEffect(() => {
    if (!profile?.id) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      subscribedRoomRef.current = null;
      setSocketConnected(false);
      setSelectedMode('duo');
      setQueueState(initialQueueState);
      setRoomState(null);
      setActiveMatch(null);
      setLastAttackResult(null);
      setQueueFeedback('');
      setQueueError('');
      return undefined;
    }

    const socket = createMatchmakingSocket();
    socketRef.current = socket;

    const handleConnect = () => {
      setSocketConnected(true);
      setQueueError('');
      socket.emit('matchmaking:subscribe', { userId: profile.id });
      if (subscribedRoomRef.current) {
        socket.emit('room:subscribe', { roomId: subscribedRoomRef.current, userId: profile.id });
      }
    };

    const handleDisconnect = () => {
      setSocketConnected(false);
    };

    const handleQueueStatus = (status) => {
      setQueueState((current) => ({
        ...current,
        ...status,
        mode: status.mode ?? current.mode,
      }));
      if (status.mode) {
        setSelectedMode(status.mode);
      }
      if (!status.room) {
        subscribedRoomRef.current = null;
        setRoomState(null);
      }
    };

    const handleRoomReady = (status) => {
      subscribedRoomRef.current = status.room.id;
      setQueueState({
        queued: false,
        queueSize: status.queueSize ?? 0,
        room: status.room,
        mode: status.mode ?? status.room.mode,
      });
      setSelectedMode(status.mode ?? status.room.mode);
      setRoomState(status.room);
      setQueueFeedback(`Room ${status.room.id} is ready for ${status.room.mode}. Waiting-room sync is live.`);
      socket.emit('room:subscribe', { roomId: status.room.id, userId: profile.id });
    };

    const handleRoomState = (room) => {
      subscribedRoomRef.current = room.id;
      setRoomState(room);
      setSelectedMode(room.mode);
      setQueueState((current) => ({
        ...current,
        room,
        mode: room.mode,
      }));
      setActiveMatch((current) => (current ? { ...current, room } : current));
    };

    const handleRoomAllReady = (room) => {
      const launchAt = Date.now() + 3000;
      setRoomState(room);
      setSelectedMode(room.mode);
      setActiveMatch({
        room,
        launchAt,
        status: 'countdown',
      });
      setQueueFeedback(`Room ${room.id} is fully ready. Launching ${room.mode} match now.`);
    };

    const handleMatchEnded = (room) => {
      setRoomState(room);
      setSelectedMode(room.mode);
      setActiveMatch((current) => (current ? { ...current, room, status: 'finished' } : { room, status: 'finished' }));
      setQueueFeedback(room.winningTeamId ? `Match ended. Winner: ${room.winningTeamId}.` : 'Match ended.');
    };

    const handleAttackResult = (result) => {
      setLastAttackResult({
        ...result,
        at: Date.now(),
      });
    };

    const handleSocketError = (payload) => {
      setQueueError(payload?.error ?? 'Queue socket failed.');
    };

    const handleRoomError = (payload) => {
      setQueueError(payload?.error ?? 'Room socket failed.');
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('matchmaking:queue-status', handleQueueStatus);
    socket.on('matchmaking:room-ready', handleRoomReady);
    socket.on('matchmaking:error', handleSocketError);
    socket.on('room:state', handleRoomState);
    socket.on('room:all-ready', handleRoomAllReady);
    socket.on('room:match-ended', handleMatchEnded);
    socket.on('room:attack-result', handleAttackResult);
    socket.on('room:error', handleRoomError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('matchmaking:queue-status', handleQueueStatus);
      socket.off('matchmaking:room-ready', handleRoomReady);
      socket.off('matchmaking:error', handleSocketError);
      socket.off('room:state', handleRoomState);
      socket.off('room:all-ready', handleRoomAllReady);
      socket.off('room:match-ended', handleMatchEnded);
      socket.off('room:attack-result', handleAttackResult);
      socket.off('room:error', handleRoomError);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [profile?.id]);

  const value = useMemo(
    () => ({
      selectedMode,
      queueState,
      roomState,
      activeMatch,
      lastAttackResult,
      queueFeedback,
      queueError,
      queueLoading,
      socketConnected,
      setSelectedMode,
      clearQueueMessages() {
        setQueueFeedback('');
        setQueueError('');
      },
      confirmMatchLaunch() {
        if (!socketRef.current || !profile?.id || !roomState?.id) {
          return;
        }

        socketRef.current.emit('room:start-live', {
          roomId: roomState.id,
          userId: profile.id,
        });
        setActiveMatch((current) => (current ? { ...current, status: 'live' } : current));
      },
      leaveActiveMatch() {
        setActiveMatch(null);
      },
      async joinQueue(mode) {
        if (!profile?.id) {
          return null;
        }

        setQueueLoading(true);
        setQueueError('');
        setQueueFeedback('');
        setSelectedMode(mode);

        try {
          const result = await matchmakingApi.joinQueue(profile.id, mode);
          setQueueState({
            queued: result.status !== 'matched',
            queueSize: result.queueSize,
            room: result.room,
            mode: result.mode,
          });
          if (result.room) {
            subscribedRoomRef.current = result.room.id;
            setRoomState(result.room);
          }
          setQueueFeedback(
            result.status === 'matched'
              ? `Room ${result.room.id} created for ${result.mode}.`
              : `You joined the ${result.mode} queue.`,
          );
          return result;
        } catch (error) {
          setQueueError(error.message);
          throw error;
        } finally {
          setQueueLoading(false);
        }
      },
      async leaveQueue() {
        if (!profile?.id) {
          return null;
        }

        setQueueLoading(true);
        setQueueError('');
        setQueueFeedback('');

        try {
          const result = await matchmakingApi.leaveQueue(profile.id, queueState.mode);
          subscribedRoomRef.current = null;
          setRoomState(null);
          setActiveMatch(null);
          setLastAttackResult(null);
          setQueueState({ queued: false, queueSize: result.queueSize, room: null, mode: result.mode ?? selectedMode });
          setQueueFeedback(result.removed ? 'You left the queue.' : 'You were not in the queue.');
          return result;
        } catch (error) {
          setQueueError(error.message);
          throw error;
        } finally {
          setQueueLoading(false);
        }
      },
      toggleRoomReady() {
        if (!socketRef.current || !profile?.id || !roomState?.id) {
          return;
        }

        socketRef.current.emit('room:toggle-ready', {
          roomId: roomState.id,
          userId: profile.id,
        });
      },
      moveInRoom(dx, dy) {
        if (!socketRef.current || !profile?.id || !roomState?.id) {
          return;
        }

        socketRef.current.emit('room:move', {
          roomId: roomState.id,
          userId: profile.id,
          dx,
          dy,
        });
      },
      attackInRoom() {
        if (!socketRef.current || !profile?.id || !roomState?.id) {
          return;
        }

        socketRef.current.emit('room:attack', {
          roomId: roomState.id,
          userId: profile.id,
        });
      },
    }),
    [activeMatch, lastAttackResult, profile?.id, queueError, queueFeedback, queueLoading, queueState, roomState, selectedMode, socketConnected],
  );

  return <MatchmakingContext.Provider value={value}>{children}</MatchmakingContext.Provider>;
}

export function useMatchmaking() {
  const context = useContext(MatchmakingContext);

  if (!context) {
    throw new Error('useMatchmaking must be used within MatchmakingProvider');
  }

  return context;
}
