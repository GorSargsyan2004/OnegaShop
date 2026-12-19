'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Product } from '@/data/mockProducts';

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  clearCart: () => void;
  totalPrice: number;
  totalItems: number;
  isCartDrawerOpen: boolean;
  drawerInitialTab: 'cart' | 'orders';
  openCartDrawer: () => void;
  openOrdersDrawer: () => void;
  closeCartDrawer: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [drawerInitialTab, setDrawerInitialTab] = useState<'cart' | 'orders'>('cart');

  const addToCart = (product: Product, quantity = 1) => {
    const safeQty = Math.max(1, Math.floor(quantity));
    setCartItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + safeQty } : item,
        );
      }
      return [...prev, { product, quantity: safeQty }];
    });
    setDrawerInitialTab('cart');
    setIsCartDrawerOpen(true);
  };

  const removeFromCart = (productId: number) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateQuantity = (productId: number, quantity: number) => {
    if (quantity < 1) return;
    setCartItems((prev) =>
      prev.map((item) => (item.product.id === productId ? { ...item, quantity } : item)),
    );
  };

  const clearCart = () => setCartItems([]);

  const openCartDrawer = () => {
    setDrawerInitialTab('cart');
    setIsCartDrawerOpen(true);
  };

  const openOrdersDrawer = () => {
    setDrawerInitialTab('orders');
    setIsCartDrawerOpen(true);
  };

  const closeCartDrawer = () => setIsCartDrawerOpen(false);

  const totalPrice = cartItems.reduce((sum, item) => {
    const activePrice = item.product.discountPrice ?? item.product.price;
    return sum + activePrice * item.quantity;
  }, 0);

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalPrice,
        totalItems,
        isCartDrawerOpen,
        drawerInitialTab,
        openCartDrawer,
        openOrdersDrawer,
        closeCartDrawer,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
