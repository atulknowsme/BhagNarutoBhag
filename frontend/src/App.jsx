import { AppRouter } from './router/router';
import { AuthSessionProvider } from './context/AuthSessionContext';
import { MatchmakingProvider } from './context/MatchmakingContext';

function App() {
  return (
    <AuthSessionProvider>
      <MatchmakingProvider>
        <AppRouter />
      </MatchmakingProvider>
    </AuthSessionProvider>
  );
}

export default App;
