'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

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

  React.useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      try {
        const payloadStr = atob(storedToken.split('.')[1]);
        const payload = JSON.parse(payloadStr);
        setToken(storedToken);
        setUserRole(payload.role);
        setUserEmail(payload.email || null);
        setIsAuthenticated(true);
      } catch (e) {
        localStorage.removeItem('token');
      }
    }
  }, []);

  const login = (jwt: string) => {
    try {
      const payloadStr = atob(jwt.split('.')[1]);
      const payload = JSON.parse(payloadStr);
      setToken(jwt);
      setUserRole(payload.role);
      setUserEmail(payload.email || null);
      setIsAuthenticated(true);
      localStorage.setItem('token', jwt);
    } catch (e) {
      console.error('Failed to parse JWT');
    }
  };

  const logout = () => {
    setToken(null);
    setUserRole(null);
    setUserEmail(null);
    setIsAuthenticated(false);
    localStorage.removeItem('token');
  };

  const toggleFavorite = (productId: number) => {
    setFavorites(prevFavorites =>
      prevFavorites.includes(productId)
        ? prevFavorites.filter(id => id !== productId)
        : [...prevFavorites, productId]
    );
  };

  const openLoginModal = () => setIsLoginModalOpen(true);
  const closeLoginModal = () => setIsLoginModalOpen(false);

  const openFavoritesDrawer = () => setIsFavoritesDrawerOpen(true);
  const closeFavoritesDrawer = () => setIsFavoritesDrawerOpen(false);

  return (
    <AuthContext.Provider value={{ 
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
      closeFavoritesDrawer
    }}>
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
