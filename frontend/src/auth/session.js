export const SESSION_STORAGE_KEY = 'bnb_session';
export const PROFILE_STORAGE_KEY = 'bnb_profile';

export function readStoredSession() {
  const storedSession = localStorage.getItem(SESSION_STORAGE_KEY);

  if (!storedSession) {
    localStorage.removeItem(PROFILE_STORAGE_KEY);
    return null;
  }

  try {
    const parsed = JSON.parse(storedSession);
    if (!parsed?.token || !parsed?.profile) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(PROFILE_STORAGE_KEY);
      return null;
    }

    return parsed;
  } catch {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(PROFILE_STORAGE_KEY);
    return null;
  }
}

export function writeStoredSession(session) {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function clearStoredSession() {
  localStorage.removeItem(SESSION_STORAGE_KEY);
  localStorage.removeItem(PROFILE_STORAGE_KEY);
}
