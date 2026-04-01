import { Navigate, Outlet } from 'react-router-dom';

import { useAuthSession } from '../context/AuthSessionContext';

export function RequireAuth() {
  const { isAuthenticated } = useAuthSession();

  if (!isAuthenticated) {
    return <Navigate replace to="/BhagNarutoBhag/" />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { isAuthenticated } = useAuthSession();

  if (isAuthenticated) {
    return <Navigate replace to="/BhagNarutoBhag/home" />;
  }

  return <Outlet />;
}
