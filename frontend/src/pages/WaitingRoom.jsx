import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useAuthSession } from '../context/AuthSessionContext';
import { useMatchmaking } from '../context/MatchmakingContext';

const systemNotes = [
  'Queue status now arrives over Socket.IO after the user subscribes on connect.',
  'Solo rooms launch at 2 players, duo rooms launch at 4 players.',
  'Once a room exists, this page immediately hands off into the pre-match room screen.',
];

export default function WaitingRoom() {
  const navigate = useNavigate();
  const { profile } = useAuthSession();
  const { leaveQueue, queueError, queueFeedback, queueLoading, queueState, roomState, socketConnected } = useMatchmaking();

  useEffect(() => {
    if (roomState?.id) {
      navigate(`/BhagNarutoBhag/room/${roomState.id}`, { replace: true });
      return;
    }

    if (!queueState.queued && !queueState.room) {
      navigate('/BhagNarutoBhag/home', { replace: true });
    }
  }, [navigate, queueState.queued, queueState.room, roomState?.id]);

  const handleLeaveQueue = async () => {
    await leaveQueue();
    navigate('/BhagNarutoBhag/home', { replace: true });
  };

  return (
    <section className="waiting-room">
      <div className="waiting-room__backdrop waiting-room__backdrop--top" />
      <div className="waiting-room__backdrop waiting-room__backdrop--bottom" />
      <div className="waiting-room__shell">
        <article className="waiting-room__hero">
          <div className="waiting-room__header">
            <p className="hub-card__eyebrow">Queue Chamber</p>
            <span className="hub-pill">{socketConnected ? 'Realtime locked' : 'Realtime reconnecting'}</span>
          </div>

          <h1>{queueState.room ? 'Opening squad room' : `Holding for ${queueState.mode} formation`}</h1>
          <p className="waiting-room__copy">
            {queueState.room
              ? `Room ${queueState.room.id} is ready. The client will hand off into the shared room as soon as the room snapshot is synced.`
              : `${profile?.displayName ?? 'Your account'} is live in the ${queueState.mode} queue. Stay here while the nodeserver completes the roster.`}
          </p>

          <div className="waiting-room__metrics">
            <div>
              <span>Queue Size</span>
              <strong>{queueState.queueSize}</strong>
            </div>
            <div>
              <span>Mode</span>
              <strong>{queueState.mode.toUpperCase()}</strong>
            </div>
            <div>
              <span>Socket</span>
              <strong>{socketConnected ? 'Connected' : 'Offline'}</strong>
            </div>
          </div>

          {queueFeedback ? <p className="hub-feedback hub-feedback--ok">{queueFeedback}</p> : null}
          {queueError ? <p className="hub-feedback hub-feedback--error">{queueError}</p> : null}

          <div className="waiting-room__actions">
            <button className="home_start-game" type="button" disabled={!queueState.room}>
              {queueState.room ? 'Opening Room' : `Searching ${queueState.mode}`}
            </button>
            <button className="hub-link hub-link--ghost" type="button" onClick={handleLeaveQueue} disabled={queueLoading}>
              Leave Queue
            </button>
            <Link className="hub-link hub-link--ghost" to="/BhagNarutoBhag/home">
              Return to Lobby
            </Link>
          </div>
        </article>

        <aside className="waiting-room__rail">
          <div className="waiting-room__panel">
            <p className="hub-card__eyebrow">Queue Feed</p>
            <div className="waiting-room__room-id">
              <span>Current Room</span>
              <strong>{queueState.room?.id ?? 'Pending'}</strong>
            </div>
            <div className="waiting-room__player-list">
              {Array.from({ length: queueState.mode === 'solo' ? 2 : 4 }).map((_, index) => {
                const playerId = queueState.room?.playerIds?.[index];
                return (
                  <div key={`slot-${index + 1}`} className="waiting-room__player-card">
                    <span>Slot {index + 1}</span>
                    <strong>{playerId ?? 'Awaiting player'}</strong>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="waiting-room__panel">
            <p className="hub-card__eyebrow">System Notes</p>
            <div className="waiting-room__notes">
              {systemNotes.map((note) => (
                <p key={note}>{note}</p>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
