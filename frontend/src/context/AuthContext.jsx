import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { clearStoredToken, getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await authService.me();
      setUser(me);
    } catch {
      clearStoredToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
    const handleUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('peopleflow:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('peopleflow:unauthorized', handleUnauthorized);
  }, [loadUser]);

  const login = useCallback(async ({ email, password, remember_me = true }) => {
    const data = await authService.login({ email, password, remember_me });
    setStoredToken(data.access_token, remember_me);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async ({ full_name, email, password }) => {
    const data = await authService.register({ full_name, email, password });
    setStoredToken(data.access_token, true);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearStoredToken();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const me = await authService.me();
    setUser(me);
    return me;
  }, []);

  const isAdmin = user?.role === 'admin';
  const isHR = user?.role === 'admin' || user?.role === 'hr_manager';
  const isEmployee = user?.role === 'employee';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin,
        isHR,
        isEmployee,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
