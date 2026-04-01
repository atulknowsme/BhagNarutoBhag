import { AppRouter } from './router/router';
import { AuthSessionProvider } from './context/AuthSessionContext';

function App() {
  return (
    <AuthSessionProvider>
      <AppRouter />
    </AuthSessionProvider>
  );
}

export default App;
