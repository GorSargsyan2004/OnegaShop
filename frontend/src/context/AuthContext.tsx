'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';

interface JwtPayload {
  sub?: string;
  role?: string;
  email?: string;
  name?: string;
  avatarUrl?: string;
  exp?: number;
}

function decodeValidJwt(jwt: string): JwtPayload | null {
  try {
    const parts = jwt.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload: JwtPayload = JSON.parse(atob(padded));
    if (payload.exp && payload.exp * 1000 <= Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

interface AuthContextType {
  isAuthenticated: boolean;
  token: string | null;
  userRole: string | null;
  userEmail: string | null;
  userName: string | null;
  userAvatar: string | null;
  login: (token: string) => void;
  logout: () => void;
  favorites: number[];
  toggleFavorite: (productId: number) => void;
  isLoginModalOpen: boolean;
  openLoginModal: () => void;
  closeLoginModal: () => void;
  isFavoritesDrawerOpen: boolean;
  openFavoritesDrawer: () => void;
  closeFavoritesDrawer: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userAvatar, setUserAvatar] = useState<string | null>(null);

  const [favorites, setFavorites] = useState<number[]>([]);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isFavoritesDrawerOpen, setIsFavoritesDrawerOpen] = useState(false);

  const expiryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearExpiryTimer = () => {
    if (expiryTimerRef.current) {
      clearTimeout(expiryTimerRef.current);
      expiryTimerRef.current = null;
    }
  };

  const logout = useCallback(() => {
    clearExpiryTimer();
    setToken(null);
    setUserRole(null);
    setUserEmail(null);
    setUserName(null);
    setUserAvatar(null);
    setIsAuthenticated(false);
    localStorage.removeItem('token');
  }, []);

  const scheduleAutoLogout = useCallback(
    (exp?: number) => {
      clearExpiryTimer();
      if (!exp) return;
      const msRemaining = exp * 1000 - Date.now();
      if (msRemaining <= 0) {
        logout();
        return;
      }
      // Cap setTimeout delay safely under 32-bit signed int max
      const safeDelay = Math.min(msRemaining, 2147483647);
      expiryTimerRef.current = setTimeout(() => {
        logout();
      }, safeDelay);
    },
    [logout],
  );

  const hydrateSession = useCallback(
    (jwt: string, persist: boolean) => {
      const payload = decodeValidJwt(jwt);
      if (!payload) {
        logout();
        return false;
      }
      setToken(jwt);
      setUserRole(payload.role || null);
      setUserEmail(payload.email || null);
      setUserName(payload.name || null);
      setUserAvatar(payload.avatarUrl || null);
      setIsAuthenticated(true);
      if (persist) {
        localStorage.setItem('token', jwt);
      }
      scheduleAutoLogout(payload.exp);
      return true;
    },
    [logout, scheduleAutoLogout],
  );

  // Restore session on mount and silently verify against /api/auth/me
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (!storedToken) return;
    const valid = hydrateSession(storedToken, false);
    if (!valid) return;

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    fetch(`${apiUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${storedToken}` },
    })
      .then((res) => {
        if (res.status === 401) {
          logout();
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((me) => {
        if (!me) return;
        setUserRole(me.role || null);
        setUserEmail(me.email || null);
        setUserName(me.name || null);
        setUserAvatar(me.avatarUrl || null);
      })
      .catch(() => {
        // Keep hydrated JWT state if API is temporarily unreachable
      });

    return () => clearExpiryTimer();
  }, [hydrateSession, logout]);

  const login = useCallback(
    (jwt: string) => {
      hydrateSession(jwt, true);
    },
    [hydrateSession],
  );

  const toggleFavorite = (productId: number) => {
    setFavorites((prevFavorites) =>
      prevFavorites.includes(productId)
        ? prevFavorites.filter((id) => id !== productId)
        : [...prevFavorites, productId],
    );
  };

  const openLoginModal = () => setIsLoginModalOpen(true);
  const closeLoginModal = () => setIsLoginModalOpen(false);

  const openFavoritesDrawer = () => setIsFavoritesDrawerOpen(true);
  const closeFavoritesDrawer = () => setIsFavoritesDrawerOpen(false);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        token,
        userRole,
        userEmail,
        userName,
        userAvatar,
        login,
        logout,
        favorites,
        toggleFavorite,
        isLoginModalOpen,
        openLoginModal,
        closeLoginModal,
        isFavoritesDrawerOpen,
        openFavoritesDrawer,
        closeFavoritesDrawer,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
