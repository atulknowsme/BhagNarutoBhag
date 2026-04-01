import { createContext, useContext, useMemo, useState } from 'react';

import { PROFILE_STORAGE_KEY, readStoredProfile } from '../auth/session';

const AuthSessionContext = createContext(null);

export function AuthSessionProvider({ children }) {
  const [profile, setProfile] = useState(() => readStoredProfile());

  const value = useMemo(
    () => ({
      profile,
      isAuthenticated: Boolean(profile),
      signIn(nextProfile) {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
        setProfile(nextProfile);
      },
      signOut() {
        localStorage.removeItem(PROFILE_STORAGE_KEY);
        setProfile(null);
      },
    }),
    [profile],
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
