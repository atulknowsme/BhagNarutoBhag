import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useAuthSession } from '../context/AuthSessionContext';
import { matchmakingApi } from '../services/matchmakingApi';

const queueModes = [
  {
    title: 'Public 2v2 Queue',
    description: 'Fastest route into live arena matches once matchmaking is connected.',
    status: 'Active API',
  },
  {
    title: 'Private Room',
    description: 'Invite friends for scrims, balance checks, and controlled test matches.',
    status: 'Next endpoint',
  },
  {
    title: 'Solo Survival',
    description: 'Warm up your movement and jutsu timing against AI-driven arena pressure.',
    status: 'Prototype track',
  },
];

function Home() {
  const navigate = useNavigate();
  const { profile, signOut } = useAuthSession();
  const [queueState, setQueueState] = useState({ queued: false, queueSize: 0, room: null });
  const [queueFeedback, setQueueFeedback] = useState('');
  const [queueError, setQueueError] = useState('');
  const [queueLoading, setQueueLoading] = useState(false);

  const controlCards = useMemo(
    () => [
      {
        label: 'Identity',
        value: 'Verified',
        detail: 'Email OTP account linked and session restored locally.',
      },
      {
        label: 'Queue',
        value: queueState.queued ? 'Waiting' : 'Idle',
        detail: queueState.queued
          ? `${queueState.queueSize} players currently waiting in Redis-backed matchmaking.`
          : 'Join the queue to create the first room through nodeserver.',
      },
      {
        label: 'Backend',
        value: 'Redis + Node',
        detail: 'Queue state lives in Redis while room creation remains in the nodeserver process.',
      },
    ],
    [queueState.queued, queueState.queueSize],
  );

  useEffect(() => {
    if (!profile?.id) {
      return undefined;
    }

    let active = true;

    const syncQueueStatus = async () => {
      try {
        const status = await matchmakingApi.getQueueStatus(profile.id);
        if (!active) {
          return;
        }

        setQueueState((current) => ({
          ...current,
          ...status,
        }));
      } catch {
        if (!active) {
          return;
        }

        setQueueError('Queue service is not reachable right now.');
      }
    };

    void syncQueueStatus();
    const interval = window.setInterval(syncQueueStatus, 5000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [profile?.id]);

  const navigateToCharacter = () => {
    navigate('/BhagNarutoBhag/chooseCharacter');
  };

  const handleJoinQueue = async () => {
    if (!profile?.id) {
      return;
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
    } catch (error) {
      setQueueError(error.message);
    } finally {
      setQueueLoading(false);
    }
  };

  const handleLeaveQueue = async () => {
    if (!profile?.id) {
      return;
    }

    setQueueLoading(true);
    setQueueError('');
    setQueueFeedback('');

    try {
      const result = await matchmakingApi.leaveQueue(profile.id);
      setQueueState({ queued: false, queueSize: result.queueSize, room: null });
      setQueueFeedback(result.removed ? 'You left the queue.' : 'You were not in the queue.');
    } catch (error) {
      setQueueError(error.message);
    } finally {
      setQueueLoading(false);
    }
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
              <span className="hub-pill">Redis queue live</span>
            </div>

            <h1>{profile?.displayName ?? 'Hidden Arena Lobby'}</h1>
            <p className="hub-card__copy">
              {profile
                ? `Signed in through ${profile.verifiedChannel}. Your profile, wallet, and protected routes are active. The queue button now talks to nodeserver matchmaking APIs.`
                : 'Profile not found. Return to onboarding and verify your account again.'}
            </p>

            <div className="hub-hero__metrics">
              <div>
                <span>Coins</span>
                <strong>{profile?.wallet?.coins ?? 0}</strong>
              </div>
              <div>
                <span>Queue Size</span>
                <strong>{queueState.queueSize}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{queueState.room ? 'Matched' : queueState.queued ? 'Waiting' : 'Ready'}</strong>
              </div>
            </div>

            <div className="hub-actions hub-actions--primary">
              <button className="home_start-game" type="button" onClick={handleJoinQueue} disabled={queueLoading}>
                {queueLoading ? 'Syncing...' : queueState.queued ? 'Refresh Queue' : 'Join 2v2 Queue'}
              </button>
              <button className="hub-link" type="button" onClick={handleLeaveQueue} disabled={queueLoading}>
                Leave Queue
              </button>
              <Link className="hub-link hub-link--ghost" to="/BhagNarutoBhag/game">
                Practice Run
              </Link>
            </div>

            {queueFeedback ? <p className="hub-feedback hub-feedback--ok">{queueFeedback}</p> : null}
            {queueError ? <p className="hub-feedback hub-feedback--error">{queueError}</p> : null}
            {queueState.room ? (
              <p className="hub-feedback hub-feedback--ok">
                Match ready in <strong>{queueState.room.id}</strong> with {queueState.room.playerIds.length} players.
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
          {queueModes.map((mode) => (
            <article key={mode.title} className="hub-mode-card">
              <span>{mode.status}</span>
              <h2>{mode.title}</h2>
              <p>{mode.description}</p>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}

export default Home;
