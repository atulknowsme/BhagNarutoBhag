import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

import ChooseCharacter from '../Components/ChooseCharacter';
import DefaultLayout from '../layout/DefaultLayout';
import About from '../pages/About';
import Auth from '../pages/Auth';
import Game from '../pages/Game';
import Home from '../pages/Home';
import { NotFound } from '../pages/NotFound';

export const AppRouter = () => {
  const [selectedCharter, setSelectedCharter] = useState('naruto');

  return (
    <Router>
      <Routes>
        <Route element={<DefaultLayout />}>
          <Route path="/BhagNarutoBhag/" element={<Auth />} />
          <Route path="/BhagNarutoBhag/home" element={<Home />} />
          <Route path="/BhagNarutoBhag/game" element={<Game character={selectedCharter} />} />
          <Route path="/BhagNarutoBhag/aboutUs" element={<About />} />
          <Route
            path="/BhagNarutoBhag/chooseCharacter"
            element={<ChooseCharacter setSelectedCharter={setSelectedCharter} />}
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Router>
  );
};
