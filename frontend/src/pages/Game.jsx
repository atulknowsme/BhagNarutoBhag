import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';

import ErrorFallback from '../Components/Error';
import { useAuthSession } from '../context/AuthSessionContext';
import { useMatchmaking } from '../context/MatchmakingContext';
import '../App.css';

import rotate from '../assets/rotate.gif';
import Logo from '../assets/narutoImg/naruto.png';
import hinata from '../assets/narutoImg/hinataRUn.gif';
import kakashi from '../assets/narutoImg/kakashi-unscreen.gif';
import naruto from '../assets/narutoImg/narutoNoBg.gif';
import viallan from '../assets/villans/danzo.gif';

const MOVE_STEP = 18;

function MultiplayerArena() {
  const { profile } = useAuthSession();
  const { activeMatch, roomState, moveInRoom, attackInRoom, lastAttackResult, leaveActiveMatch } = useMatchmaking();

  useEffect(() => {
    const handleKeyDown = (event) => {
      const movementMap = {
        ArrowUp: { dx: 0, dy: -MOVE_STEP },
        ArrowDown: { dx: 0, dy: MOVE_STEP },
        ArrowLeft: { dx: -MOVE_STEP, dy: 0 },
        ArrowRight: { dx: MOVE_STEP, dy: 0 },
        w: { dx: 0, dy: -MOVE_STEP },
        s: { dx: 0, dy: MOVE_STEP },
        a: { dx: -MOVE_STEP, dy: 0 },
        d: { dx: MOVE_STEP, dy: 0 },
      };

      if (event.key === ' ') {
        event.preventDefault();
        attackInRoom();
        return;
      }

      const movement = movementMap[event.key];
      if (!movement) {
        return;
      }

      event.preventDefault();
      moveInRoom(movement.dx, movement.dy);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [attackInRoom, moveInRoom]);

  const arena = roomState?.arena ?? { width: 880, height: 460, playerSize: 48, attackRange: 92 };
  const players = roomState?.players ?? [];
  const currentPlayer = players.find((player) => player.userId === profile?.id) ?? null;
  const winner = roomState?.winningTeamId
    ? roomState.mode === 'solo'
      ? players.find((player) => player.userId === roomState.winnerId) ?? null
      : roomState.winningTeamId
    : null;

  const attackMessage = useMemo(() => {
    if (!lastAttackResult) {
      return 'Press Space to attack when an enemy player is within range.';
    }

    if (!lastAttackResult.hit) {
      return lastAttackResult.attackerId === profile?.id ? 'Your attack missed.' : 'An opponent swung and missed.';
    }

    if (lastAttackResult.attackerId === profile?.id) {
      return `Direct hit on ${lastAttackResult.targetId}.`;
    }

    if (lastAttackResult.targetId === profile?.id) {
      return 'You were hit. Reposition or strike back.';
    }

    return `${lastAttackResult.attackerId} hit ${lastAttackResult.targetId}.`;
  }, [lastAttackResult, profile?.id]);

  return (
    <div className="game-shell">
      <section className="match-brief">
        <div>
          <span className="hub-card__eyebrow">Live Match Session</span>
          <h2>{activeMatch?.room?.id ?? roomState?.id}</h2>
          <p>
            {roomState?.mode === 'solo'
              ? 'Solo 1v1 duel is active. Movement and melee hits are now resolved through room socket events with HP tracked on the server.'
              : 'Duo 2v2 skirmish is active. Team-based combat resolves on the server with shared room state for all four players.'}
          </p>
        </div>
        <div className="match-brief__meta">
          <div>
            <span>Status</span>
            <strong>{roomState?.status === 'finished' ? 'Finished' : activeMatch?.status === 'live' ? 'Live' : 'Launching'}</strong>
          </div>
          <div>
            <span>Mode</span>
            <strong>{roomState?.mode?.toUpperCase() ?? 'LIVE'}</strong>
          </div>
          <div>
            <span>Player HP</span>
            <strong>
              {currentPlayer?.hp ?? 0} / {currentPlayer?.maxHp ?? 100}
            </strong>
          </div>
        </div>
        <div className="match-brief__roster">
          {players.map((player) => (
            <div
              key={player.userId}
              className={`match-brief__player ${player.ready ? 'match-brief__player--ready' : ''} ${!player.isAlive ? 'match-brief__player--down' : ''}`}
            >
              <span>
                {player.userId === profile?.id ? 'You' : 'Player'}
                {roomState?.mode === 'duo' ? ` • ${player.teamId.toUpperCase()}` : ''}
              </span>
              <strong>{player.userId === profile?.id ? profile?.displayName ?? player.userId : player.userId}</strong>
              <p>{player.isAlive ? `${player.hp} HP` : 'Defeated'}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="arena-shell">
        <div className="arena-shell__hud">
          <div>
            <span>Room</span>
            <strong>{roomState?.id}</strong>
          </div>
          <div>
            <span>Alive</span>
            <strong>{roomState?.aliveCount ?? players.filter((player) => player.isAlive).length}</strong>
          </div>
          <div>
            <span>Mode</span>
            <strong>{roomState?.mode === 'solo' ? '1v1 Duel' : '2v2 Teams'}</strong>
          </div>
        </div>

        <p className="arena-shell__hint">{attackMessage}</p>

        <div className="arena-board" style={{ width: `${arena.width}px`, height: `${arena.height}px` }}>
          {players.map((player, index) => (
            <div
              key={player.userId}
              className={`arena-player ${player.userId === profile?.id ? 'arena-player--self' : ''} ${
                player.teamId === currentPlayer?.teamId ? 'arena-player--ally' : 'arena-player--enemy'
              } ${!player.isAlive ? 'arena-player--down' : ''}`}
              style={{
                width: `${arena.playerSize}px`,
                height: `${arena.playerSize}px`,
                transform: `translate(${player.position.x}px, ${player.position.y}px)`,
              }}
            >
              <span>{index + 1}</span>
              <strong>{player.userId === profile?.id ? 'You' : player.teamId === currentPlayer?.teamId ? 'Ally' : 'Enemy'}</strong>
              <small>{player.hp}</small>
            </div>
          ))}
        </div>

        {roomState?.status === 'finished' ? (
          <div className="arena-result">
            <div>
              <span className="hub-card__eyebrow">Match Result</span>
              <h3>
                {roomState.mode === 'solo'
                  ? winner?.userId === profile?.id
                    ? 'You win'
                    : 'Duel complete'
                  : currentPlayer?.teamId === roomState.winningTeamId
                    ? 'Your team wins'
                    : 'Match complete'}
              </h3>
              <p>
                {roomState.mode === 'solo'
                  ? winner && typeof winner !== 'string'
                    ? `${winner.userId} is the last ninja standing.`
                    : 'Winner data is unavailable.'
                  : `Winning team: ${roomState.winningTeamId?.toUpperCase() ?? 'UNKNOWN'}.`}
              </p>
            </div>
            <div className="arena-result__actions">
              <Link className="home_start-game" to="/BhagNarutoBhag/home" onClick={leaveActiveMatch}>
                Return to Lobby
              </Link>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function LegacyRunner({ character }) {
  const [jump, setJump] = useState(false);
  const [isPause, setIsPause] = useState(false);
  const [score, setScore] = useState(0);
  const [portrait, setPortrait] = useState(window.matchMedia('(orientation:portrait)').matches);
  const [gameCharacter, setGameCharacter] = useState(naruto);
  const [highScore, setHighScore] = useState(0);
  const heroRef = useRef(null);
  const villanRef = useRef(null);
  const scoreRef = useRef(null);
  const storedHighScore = localStorage.getItem('HighScore');

  useEffect(() => {
    const mediaQuery = window.matchMedia('(orientation:portrait)');
    const handleOrientationChange = (event) => {
      setPortrait(event.matches);
    };

    mediaQuery.addEventListener('change', handleOrientationChange);

    return () => {
      mediaQuery.removeEventListener('change', handleOrientationChange);
    };
  }, []);

  useEffect(() => {
    setHighScore(storedHighScore || 0);
  }, [storedHighScore]);

  useEffect(() => {
    if (score > storedHighScore) {
      setHighScore(score);
      localStorage.setItem('HighScore', score.toString());
    }
  }, [score, storedHighScore]);

  useEffect(() => {
    if (character === 'naruto') {
      setGameCharacter(naruto);
    } else if (character === 'hinata') {
      setGameCharacter(hinata);
    } else if (character === 'kakashi') {
      setGameCharacter(kakashi);
    }
  }, [character]);

  useEffect(() => {
    const jumpHero = (event) => {
      if (event.key === 'ArrowUp' && jump === false) {
        setJump(true);
      }
    };

    const handleGameLogic = () => {
      if (!isPause) {
        return;
      }

      setScore((current) => current + 1);

      const hero = heroRef.current;
      const villan = villanRef.current;
      if (!hero || !villan) {
        return;
      }

      const heroTop = parseInt(window.getComputedStyle(hero).getPropertyValue('top'), 10);
      const villanLeft = parseInt(window.getComputedStyle(villan).getPropertyValue('left'), 10);

      if (!portrait && villanLeft < 0 && villanLeft > -50 && heroTop > 300) {
        Swal.fire('Game Over');
        setScore(0);
        setIsPause(false);
      }

      if (window.matchMedia('(max-width: 1000px)').matches && villanLeft < 0 && villanLeft > -50 && heroTop > 150) {
        Swal.fire('Game Over');
        setScore(0);
        setIsPause(false);
      }
    };

    const handleJumpTimeout = window.setTimeout(() => {
      if (jump) {
        setJump(false);
      }
    }, 1000);

    const gameInterval = window.setInterval(handleGameLogic, 20);
    window.addEventListener('keydown', jumpHero);

    return () => {
      window.clearInterval(gameInterval);
      window.clearTimeout(handleJumpTimeout);
      window.removeEventListener('keydown', jumpHero);
    };
  }, [jump, isPause, portrait]);

  return portrait ? (
    <div className="ChangeModal">
      Rotate You device!
      <img src={rotate} alt="Rotate device" />
    </div>
  ) : (
    <div className="game-shell">
      <div className="game">
        <div className="top">
          <img src={Logo} alt="logo" />
          <button
            className="play"
            onClick={() => {
              setIsPause((current) => !current);
              setScore(0);
            }}
          >
            {isPause ? 'Pause' : 'Play'}
          </button>
          <div>
            <div>HighScore :{highScore}</div>
            <div ref={scoreRef} className="score">
              Score : {score}
            </div>
          </div>
        </div>

        <div id="hero" className={jump ? 'jump-animation' : ''} ref={heroRef} onClick={() => setJump(true)}>
          <img src={gameCharacter} alt="hero" />
        </div>
        <div id="villan" className={isPause ? 'villan-animation' : ''} ref={villanRef}>
          <img src={viallan} alt="villain" />
        </div>
      </div>
    </div>
  );
}

function Game(props) {
  const { activeMatch } = useMatchmaking();

  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      {activeMatch?.status === 'live' || activeMatch?.status === 'finished' ? (
        <MultiplayerArena />
      ) : (
        <LegacyRunner character={props.character} />
      )}
    </ErrorBoundary>
  );
}

export default Game;
