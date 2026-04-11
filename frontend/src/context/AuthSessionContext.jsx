import { createContext, useContext, useMemo, useState } from 'react';

import { clearStoredSession, readStoredSession, writeStoredSession } from '../auth/session';

const AuthSessionContext = createContext(null);

export function AuthSessionProvider({ children }) {
  const [session, setSession] = useState(() => readStoredSession());

  const value = useMemo(
    () => ({
      session,
      token: session?.token ?? null,
      profile: session?.profile ?? null,
      isAuthenticated: Boolean(session?.token && session?.profile),
      signIn(nextSession) {
        writeStoredSession(nextSession);
        setSession(nextSession);
      },
      signOut() {
        clearStoredSession();
        setSession(null);
      },
    }),
    [session],
  );

  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
}

export function useAuthSession() {
  const context = useContext(AuthSessionContext);

  if (!context) {
    throw new Error('useAuthSession must be used within AuthSessionProvider');
  }

  return context;
}
