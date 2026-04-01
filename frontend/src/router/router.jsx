import { useState } from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';

import ChooseCharacter from '../Components/ChooseCharacter';
import DefaultLayout from '../layout/DefaultLayout';
import About from '../pages/About';
import Auth from '../pages/Auth';
import Game from '../pages/Game';
import Home from '../pages/Home';
import { NotFound } from '../pages/NotFound';
import RoomLobby from '../pages/RoomLobby';
import WaitingRoom from '../pages/WaitingRoom';
import { PublicOnlyRoute, RequireAuth } from './guards';

export const AppRouter = () => {
  const [selectedCharter, setSelectedCharter] = useState('naruto');

  return (
    <Router>
      <Routes>
        <Route element={<DefaultLayout />}>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/BhagNarutoBhag/" element={<Auth />} />
          </Route>

          <Route element={<RequireAuth />}>
            <Route path="/BhagNarutoBhag/home" element={<Home />} />
            <Route path="/BhagNarutoBhag/waiting-room" element={<WaitingRoom />} />
            <Route path="/BhagNarutoBhag/room/:roomId" element={<RoomLobby />} />
            <Route path="/BhagNarutoBhag/game" element={<Game character={selectedCharter} />} />
            <Route
              path="/BhagNarutoBhag/chooseCharacter"
              element={<ChooseCharacter setSelectedCharter={setSelectedCharter} />}
            />
          </Route>

          <Route path="/BhagNarutoBhag/aboutUs" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Router>
  );
};
