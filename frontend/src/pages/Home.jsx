import { Link, useNavigate } from 'react-router-dom';

import { useAuthSession } from '../context/AuthSessionContext';
import { useMatchmaking } from '../context/MatchmakingContext';

const queueModes = [
  {
    mode: 'solo',
    title: 'Solo Queue',
    description: '1v1 showdown. Two players enter, one winner leaves.',
    status: '2 players',
  },
  {
    mode: 'duo',
    title: 'Duo Queue',
    description: '2v2 skirmish with team-based survival and shared victory.',
    status: '4 players',
  },
  {
    mode: 'practice',
    title: 'Practice Run',
    description: 'Warm up movement, attacks, and timing before queueing for a real match.',
    status: 'Legacy fallback',
  },
];

function Home() {
  const navigate = useNavigate();
  const { profile, signOut } = useAuthSession();
  const { queueError, queueFeedback, queueLoading, queueState, selectedMode, joinQueue, leaveQueue, socketConnected } = useMatchmaking();

  const controlCards = [
    {
      label: 'Identity',
      value: 'Verified',
      detail: 'Email OTP account linked and session restored locally.',
    },
    {
      label: 'Queue',
      value: queueState.queued ? queueState.mode.toUpperCase() : 'Idle',
      detail: queueState.queued
        ? `${queueState.queueSize} players currently waiting in the ${queueState.mode} queue.`
        : 'Choose solo or duo and enter the queue from the arena lobby.',
    },
    {
      label: 'Socket',
      value: socketConnected ? 'Connected' : 'Offline',
      detail: socketConnected
        ? 'Queue and room updates stream from nodeserver without polling.'
        : 'Realtime sync is disconnected. HTTP actions still work when the API is reachable.',
    },
  ];

  const navigateToCharacter = () => {
    navigate('/BhagNarutoBhag/chooseCharacter');
  };

  const handleJoinQueue = async (mode) => {
    const result = await joinQueue(mode);

    if (result) {
      navigate('/BhagNarutoBhag/waiting-room');
    }
  };

  const handleLeaveQueue = async () => {
    await leaveQueue();
  };

  const handleSignOut = () => {
    signOut();
    navigate('/BhagNarutoBhag/', { replace: true });
  };

  return (
    <div className="game game--hub">
      <div className="home home--hub">
        <section className="hub-grid">
          <article className="hub-hero">
            <div className="hub-hero__header">
              <p className="hub-card__eyebrow">Arena Lobby</p>
              <span className="hub-pill">{socketConnected ? 'Socket online' : 'Socket reconnecting'}</span>
            </div>

            <h1>{profile?.displayName ?? 'Hidden Arena Lobby'}</h1>
            <p className="hub-card__copy">
              {profile
                ? `Signed in through ${profile.verifiedChannel}. Choose between solo 1v1 or duo 2v2 and carry that mode through queue, room, and live match flow.`
                : 'Profile not found. Return to onboarding and verify your account again.'}
            </p>

            <div className="hub-hero__metrics">
              <div>
                <span>Coins</span>
                <strong>{profile?.wallet?.coins ?? 0}</strong>
              </div>
              <div>
                <span>Selected Mode</span>
                <strong>{selectedMode.toUpperCase()}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{queueState.room ? 'Matched' : queueState.queued ? 'Waiting' : 'Ready'}</strong>
              </div>
            </div>

            <div className="hub-actions hub-actions--primary">
              <button className="home_start-game" type="button" onClick={() => handleJoinQueue('solo')} disabled={queueLoading}>
                {queueLoading && selectedMode === 'solo' ? 'Syncing...' : 'Join Solo'}
              </button>
              <button className="hub-link" type="button" onClick={() => handleJoinQueue('duo')} disabled={queueLoading}>
                {queueLoading && selectedMode === 'duo' ? 'Syncing...' : 'Join Duo'}
              </button>
              <Link className="hub-link hub-link--ghost" to="/BhagNarutoBhag/game">
                Practice Run
              </Link>
            </div>

            <div className="hub-actions hub-actions--secondary">
              <button className="hub-link hub-link--ghost" type="button" onClick={handleLeaveQueue} disabled={queueLoading}>
                Leave Queue
              </button>
            </div>

            {queueFeedback ? <p className="hub-feedback hub-feedback--ok">{queueFeedback}</p> : null}
            {queueError ? <p className="hub-feedback hub-feedback--error">{queueError}</p> : null}
            {queueState.room ? (
              <p className="hub-feedback hub-feedback--ok">
                Match ready in <strong>{queueState.room.id}</strong> for <strong>{queueState.room.mode}</strong> with {queueState.room.playerIds.length} players.
              </p>
            ) : null}
          </article>

          <aside className="hub-rail">
            <div className="hub-panel">
              <p className="hub-card__eyebrow">Profile</p>
              <div className="hub-profile">
                <div className="hub-avatar">{profile?.displayName?.slice(0, 1)?.toUpperCase() ?? 'N'}</div>
                <div>
                  <strong>{profile?.displayName ?? 'Unknown Ninja'}</strong>
                  <span>{profile?.email ?? 'No verified email'}</span>
                </div>
              </div>
              <div className="hub-panel__list">
                {controlCards.map((item) => (
                  <div key={item.label} className="hub-panel__row">
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                    <p>{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="hub-panel hub-panel--actions">
              <p className="hub-card__eyebrow">Quick Actions</p>
              <button className="hub-link" type="button" onClick={navigateToCharacter}>
                Choose Character
              </button>
              <Link className="hub-link hub-link--ghost" to="/BhagNarutoBhag/aboutUs">
                About Project
              </Link>
              <button className="hub-link hub-link--ghost" type="button" onClick={handleSignOut}>
                Sign Out
              </button>
            </div>
          </aside>
        </section>

        <section className="hub-strip">
          {queueModes.map((modeCard) => (
            <article key={modeCard.title} className={`hub-mode-card ${selectedMode === modeCard.mode ? 'hub-mode-card--active' : ''}`}>
              <span>{modeCard.status}</span>
              <h2>{modeCard.title}</h2>
              <p>{modeCard.description}</p>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}

export default Home;
