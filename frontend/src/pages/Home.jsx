import { Link, useNavigate } from 'react-router-dom';

import { useAuthSession } from '../context/AuthSessionContext';

function Home() {
  const navigate = useNavigate();
  const { profile, signOut } = useAuthSession();

  const navigateToCharacter = () => {
    navigate('/BhagNarutoBhag/chooseCharacter');
  };

  const handleSignOut = () => {
    signOut();
    navigate('/BhagNarutoBhag/', { replace: true });
  };

  return (
    <div className="game game--hub">
      <div className="home home--hub">
        <div className="hub-card">
          <p className="hub-card__eyebrow">Mission Control</p>
          <h1>{profile?.displayName ?? 'Hidden Arena Lobby'}</h1>
          <p className="hub-card__copy">
            {profile
              ? `Verified via ${profile.verifiedChannel}. Wallet ready with ${profile.wallet?.coins ?? 0} coins.`
              : 'Profile not found. Return to onboarding and verify your account again.'}
          </p>

          <div className="hub-actions">
            <Link className="home_start-game" to="/BhagNarutoBhag/game">
              Start Game
            </Link>
            <button className="hub-link" type="button" onClick={navigateToCharacter}>
              Choose Character
            </button>
            <Link className="hub-link" to="/BhagNarutoBhag/aboutUs">
              About Us
            </Link>
            <button className="hub-link hub-link--ghost" type="button" onClick={handleSignOut}>
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;
