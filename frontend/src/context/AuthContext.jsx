import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [skills, setSkills] = useState([]);
  const [wallet, setWallet] = useState(null);
  const [levelInfo, setLevelInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  const applyAuthData = useCallback((data) => {
    setUser(data.user || null);
    setSkills(data.skills || []);
    setWallet(data.wallet || null);
    setLevelInfo(data.levelInfo || null);
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      applyAuthData(data);
    } catch {
      setUser(null);
      setSkills([]);
      setWallet(null);
      setLevelInfo(null);
    } finally {
      setIsLoading(false);
    }
  }, [applyAuthData]);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const login = useCallback(
    async (credentials) => {
      const { data } = await api.post('/auth/login', credentials);
      applyAuthData(data);
      queryClient.clear();
      return data;
    },
    [applyAuthData, queryClient]
  );

  const signup = useCallback(
    async (payload) => {
      const { data } = await api.post('/auth/signup', payload);
      applyAuthData(data);
      queryClient.clear();
      return data;
    },
    [applyAuthData, queryClient]
  );

  const googleLogin = useCallback(
    async (payload) => {
      const { data } = await api.post('/auth/google', payload);
      if (data?.user && !data?.needsRoleSelection) {
        applyAuthData(data);
        queryClient.clear();
      }
      return data;
    },
    [applyAuthData, queryClient]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
      setSkills([]);
      setWallet(null);
      setLevelInfo(null);
      queryClient.clear();
    }
  }, [queryClient]);

  const value = {
    user,
    skills,
    wallet,
    levelInfo,
    setUser,
    setSkills,
    setWallet,
    isLoading,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'admin',
    login,
    signup,
    googleLogin,
    logout,
    refreshAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
