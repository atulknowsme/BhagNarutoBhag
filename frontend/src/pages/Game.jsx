import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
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
  const { activeMatch, roomState, moveInRoom } = useMatchmaking();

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
  }, [moveInRoom]);

  const arena = roomState?.arena ?? { width: 880, height: 460, playerSize: 48 };
  const players = roomState?.players ?? [];

  return (
    <div className="game-shell">
      <section className="match-brief">
        <div>
          <span className="hub-card__eyebrow">Live Match Session</span>
          <h2>{activeMatch?.room?.id ?? roomState?.id}</h2>
          <p>
            Minimal realtime arena is active. Movement is now synchronized through room socket events while combat still remains a later gameplay pass.
          </p>
        </div>
        <div className="match-brief__meta">
          <div>
            <span>Status</span>
            <strong>{activeMatch?.status === 'live' ? 'Live' : 'Launching'}</strong>
          </div>
          <div>
            <span>Player</span>
            <strong>{profile?.displayName ?? 'Unknown Ninja'}</strong>
          </div>
          <div>
            <span>Controls</span>
            <strong>Arrow keys / WASD</strong>
          </div>
        </div>
        <div className="match-brief__roster">
          {players.map((player) => (
            <div key={player.userId} className={`match-brief__player ${player.ready ? 'match-brief__player--ready' : ''}`}>
              <span>{player.userId === profile?.id ? 'You' : 'Player'}</span>
              <strong>{player.userId === profile?.id ? profile?.displayName ?? player.userId : player.userId}</strong>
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
            <span>Players</span>
            <strong>{players.length}</strong>
          </div>
          <div>
            <span>Phase</span>
            <strong>Movement Sync</strong>
          </div>
        </div>

        <div className="arena-board" style={{ width: `${arena.width}px`, height: `${arena.height}px` }}>
          {players.map((player, index) => (
            <div
              key={player.userId}
              className={`arena-player ${player.userId === profile?.id ? 'arena-player--self' : ''}`}
              style={{
                width: `${arena.playerSize}px`,
                height: `${arena.playerSize}px`,
                transform: `translate(${player.position.x}px, ${player.position.y}px)`,
              }}
            >
              <span>{index + 1}</span>
              <strong>{player.userId === profile?.id ? 'You' : 'Ninja'}</strong>
            </div>
          ))}
        </div>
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
      {activeMatch?.status === 'live' ? <MultiplayerArena /> : <LegacyRunner character={props.character} />}
    </ErrorBoundary>
  );
}

export default Game;
