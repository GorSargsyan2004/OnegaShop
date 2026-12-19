'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';

interface AuthContextType {
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  userRole: string | null;
  userEmail: string | null;
  userName: string | null;
  userAvatar: string | null;
  refreshSession: () => Promise<boolean>;
  logout: () => Promise<void>;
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
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userAvatar, setUserAvatar] = useState<string | null>(null);

  const [favorites, setFavorites] = useState<number[]>([]);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isFavoritesDrawerOpen, setIsFavoritesDrawerOpen] = useState(false);

  const clearClientState = useCallback(() => {
    setUserRole(null);
    setUserEmail(null);
    setUserName(null);
    setUserAvatar(null);
    setIsAuthenticated(false);
  }, []);

  const refreshSession = useCallback(async (): Promise<boolean> => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    try {
      const res = await fetch(`${apiUrl}/api/auth/me`, {
        credentials: 'include',
      });
      if (!res.ok) {
        clearClientState();
        return false;
      }
      const me = await res.json();
      setUserRole(me.role || null);
      setUserEmail(me.email || null);
      setUserName(me.name || null);
      setUserAvatar(me.avatarUrl || null);
      setIsAuthenticated(true);
      return true;
    } catch {
      clearClientState();
      return false;
    } finally {
      setIsAuthLoading(false);
    }
  }, [clearClientState]);

  useEffect(() => {
    // Remove any legacy localStorage JWT tokens now that sessions use HttpOnly cookies
    try {
      localStorage.removeItem('token');
    } catch {}
    refreshSession();
  }, [refreshSession]);

  const logout = useCallback(async () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    try {
      await fetch(`${apiUrl}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // Clear local state even if network fails
    } finally {
      clearClientState();
    }
  }, [clearClientState]);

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
        isAuthLoading,
        userRole,
        userEmail,
        userName,
        userAvatar,
        refreshSession,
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
