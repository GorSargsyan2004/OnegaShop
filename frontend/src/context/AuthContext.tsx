'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface JwtPayload {
  sub?: string;
  role?: string;
  email?: string;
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

  const [favorites, setFavorites] = useState<number[]>([]);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isFavoritesDrawerOpen, setIsFavoritesDrawerOpen] = useState(false);

  const logout = () => {
    setToken(null);
    setUserRole(null);
    setUserEmail(null);
    setIsAuthenticated(false);
    localStorage.removeItem('token');
  };

  React.useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      const payload = decodeValidJwt(storedToken);
      if (payload) {
        setToken(storedToken);
        setUserRole(payload.role || null);
        setUserEmail(payload.email || null);
        setIsAuthenticated(true);
      } else {
        localStorage.removeItem('token');
      }
    }
  }, []);

  const login = (jwt: string) => {
    const payload = decodeValidJwt(jwt);
    if (!payload) {
      console.error('Invalid or expired JWT');
      logout();
      return;
    }
    setToken(jwt);
    setUserRole(payload.role || null);
    setUserEmail(payload.email || null);
    setIsAuthenticated(true);
    localStorage.setItem('token', jwt);
  };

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
