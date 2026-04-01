import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { useAuthSession } from '../context/AuthSessionContext';
import { useMatchmaking } from '../context/MatchmakingContext';

export default function RoomLobby() {
  const navigate = useNavigate();
  const { roomId } = useParams();
  const { profile } = useAuthSession();
  const { roomState, queueError, queueFeedback, socketConnected, toggleRoomReady } = useMatchmaking();

  useEffect(() => {
    if (!roomState?.id) {
      navigate('/BhagNarutoBhag/home', { replace: true });
      return;
    }

    if (roomId && roomState.id !== roomId) {
      navigate(`/BhagNarutoBhag/room/${roomState.id}`, { replace: true });
    }
  }, [navigate, roomId, roomState?.id]);

  const currentPlayer = useMemo(
    () => roomState?.players?.find((player) => player.userId === profile?.id) ?? null,
    [profile?.id, roomState?.players],
  );

  if (!roomState) {
    return null;
  }

  return (
    <section className="room-lobby">
      <div className="room-lobby__shell">
        <article className="room-lobby__hero">
          <div className="room-lobby__header">
            <p className="hub-card__eyebrow">Pre-Match Room</p>
            <span className="hub-pill">{socketConnected ? 'Room sync live' : 'Room sync reconnecting'}</span>
          </div>

          <h1>{roomState.status === 'ready' ? 'Squad locked in' : 'Prepare your squad'}</h1>
          <p className="room-lobby__copy">
            All four players must ready up before the live match handoff can happen. This screen is now driven by room-wide socket events.
          </p>

          <div className="room-lobby__metrics">
            <div>
              <span>Room</span>
              <strong>{roomState.id}</strong>
            </div>
            <div>
              <span>Ready Count</span>
              <strong>{roomState.readyCount} / {roomState.players.length}</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{roomState.status === 'ready' ? 'Launch ready' : 'Awaiting players'}</strong>
            </div>
          </div>

          <div className="room-lobby__actions">
            <button className="home_start-game" type="button" onClick={toggleRoomReady}>
              {currentPlayer?.ready ? 'Unset Ready' : 'Ready Up'}
            </button>
            <Link className="hub-link hub-link--ghost" to="/BhagNarutoBhag/home">
              Back to Lobby
            </Link>
            <Link className="hub-link hub-link--ghost" to="/BhagNarutoBhag/game">
              Practice Scene
            </Link>
          </div>

          {queueFeedback ? <p className="hub-feedback hub-feedback--ok">{queueFeedback}</p> : null}
          {queueError ? <p className="hub-feedback hub-feedback--error">{queueError}</p> : null}
        </article>

        <aside className="room-lobby__rail">
          <div className="room-lobby__panel">
            <p className="hub-card__eyebrow">Squad Board</p>
            <div className="room-lobby__players">
              {roomState.players.map((player, index) => (
                <div key={player.userId} className={`room-lobby__player ${player.ready ? 'room-lobby__player--ready' : ''}`}>
                  <span>Slot {index + 1}</span>
                  <strong>{player.userId === profile?.id ? `${profile.displayName} (You)` : player.userId}</strong>
                  <p>{player.ready ? 'Ready for launch' : 'Waiting on confirmation'}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="room-lobby__panel">
            <p className="hub-card__eyebrow">Launch Notes</p>
            <div className="room-lobby__notes">
              <p>Room membership is now synchronized through Socket.IO room subscriptions.</p>
              <p>Ready toggles are broadcast to every player in the room immediately.</p>
              <p>The next step is swapping this screen for a live countdown and gameplay transition.</p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
