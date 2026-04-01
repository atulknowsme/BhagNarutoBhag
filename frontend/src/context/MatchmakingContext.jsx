import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { matchmakingApi } from '../services/matchmakingApi';
import { createMatchmakingSocket } from '../services/matchmakingSocket';
import { useAuthSession } from './AuthSessionContext';

const MatchmakingContext = createContext(null);

const initialQueueState = {
  queued: false,
  queueSize: 0,
  room: null,
};

export function MatchmakingProvider({ children }) {
  const { profile } = useAuthSession();
  const socketRef = useRef(null);
  const [queueState, setQueueState] = useState(initialQueueState);
  const [queueFeedback, setQueueFeedback] = useState('');
  const [queueError, setQueueError] = useState('');
  const [queueLoading, setQueueLoading] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  useEffect(() => {
    if (!profile?.id) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      setSocketConnected(false);
      setQueueState(initialQueueState);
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
    };

    const handleDisconnect = () => {
      setSocketConnected(false);
    };

    const handleQueueStatus = (status) => {
      setQueueState((current) => ({
        ...current,
        ...status,
      }));
    };

    const handleRoomReady = (status) => {
      setQueueState({
        queued: false,
        queueSize: status.queueSize ?? 0,
        room: status.room,
      });
      setQueueFeedback(`Room ${status.room.id} is ready. Waiting-room sync is live.`);
    };

    const handleSocketError = (payload) => {
      setQueueError(payload?.error ?? 'Queue socket failed.');
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('matchmaking:queue-status', handleQueueStatus);
    socket.on('matchmaking:room-ready', handleRoomReady);
    socket.on('matchmaking:error', handleSocketError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('matchmaking:queue-status', handleQueueStatus);
      socket.off('matchmaking:room-ready', handleRoomReady);
      socket.off('matchmaking:error', handleSocketError);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [profile?.id]);

  const value = useMemo(
    () => ({
      queueState,
      queueFeedback,
      queueError,
      queueLoading,
      socketConnected,
      clearQueueMessages() {
        setQueueFeedback('');
        setQueueError('');
      },
      async joinQueue() {
        if (!profile?.id) {
          return null;
        }

        setQueueLoading(true);
        setQueueError('');
        setQueueFeedback('');

        try {
          const result = await matchmakingApi.joinQueue(profile.id);
          setQueueState({
            queued: result.status !== 'matched',
            queueSize: result.queueSize,
            room: result.room,
          });
          setQueueFeedback(
            result.status === 'matched'
              ? `Room ${result.room.id} created for ${result.room.playerIds.length} players.`
              : 'You joined the 2v2 queue.',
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
          const result = await matchmakingApi.leaveQueue(profile.id);
          setQueueState({ queued: false, queueSize: result.queueSize, room: null });
          setQueueFeedback(result.removed ? 'You left the queue.' : 'You were not in the queue.');
          return result;
        } catch (error) {
          setQueueError(error.message);
          throw error;
        } finally {
          setQueueLoading(false);
        }
      },
    }),
    [profile?.id, queueError, queueFeedback, queueLoading, queueState, socketConnected],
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
