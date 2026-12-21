import { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { api, setUnauthorizedHandler } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));

  function logout() {
    localStorage.removeItem('token');
    setToken(null);
  }

  // mode: 'login' або 'register'
  async function signIn(mode, credentials) {
    const data = await api(`/auth/${mode}`, { method: 'POST', body: credentials });
    localStorage.setItem('token', data.token);
    setToken(data.token);
  }

  useEffect(() => setUnauthorizedHandler(logout), []);

  return (
    <AuthContext.Provider value={{ isLoggedIn: Boolean(token), signIn, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

export function RequireAuth() {
  return useAuth().isLoggedIn ? <Outlet /> : <Navigate to="/login" replace />;
}
