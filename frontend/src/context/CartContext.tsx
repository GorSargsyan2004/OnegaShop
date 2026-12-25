'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Product } from '@/data/mockProducts';
import { trackStoreEvent } from '@/utils/analytics';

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

const CART_STORAGE_KEY = 'onega_cart_v1';

const CartContext = createContext<CartContextType | undefined>(undefined);

function getActiveUnitPrice(product: Product): number {
  const orig = Number(product.price ?? 0);
  const safeOrig = Number.isFinite(orig) && orig >= 0 ? orig : 0;
  const rawDisc = product.discountPrice as unknown;
  const disc =
    rawDisc !== undefined && rawDisc !== null && rawDisc !== '' ? Number(rawDisc) : NaN;
  if (Number.isFinite(disc) && disc > 0 && disc < safeOrig) {
    return disc;
  }
  return safeOrig;
}

function getMaxAllowedQty(product: Product): number {
  const rawQty = (product as any).quantity;
  const available = (product as any).isAvailable !== false;
  if (!available) return 0;
  if (rawQty !== undefined && rawQty !== null) {
    const parsed = Number(rawQty);
    if (Number.isFinite(parsed)) {
      return Math.max(0, Math.floor(parsed));
    }
  }
  return Infinity;
}

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [drawerInitialTab, setDrawerInitialTab] = useState<'cart' | 'orders'>('cart');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(
            (item: any) =>
              item &&
              item.product &&
              typeof item.product.id === 'number' &&
              typeof item.quantity === 'number' &&
              item.quantity >= 1,
          );
          setCartItems(valid);
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setHasHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems, hasHydrated]);

  const addToCart = useCallback((product: Product, quantity = 1) => {
    const maxAllowed = getMaxAllowedQty(product);
    if (maxAllowed <= 0) return;
    const safeQty = Math.max(1, Math.floor(quantity));
    setCartItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        const capped = Math.min(maxAllowed, existing.quantity + safeQty);
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: capped } : item,
        );
      }
      return [...prev, { product, quantity: Math.min(maxAllowed, safeQty) }];
    });
    setDrawerInitialTab('cart');
    setIsCartDrawerOpen(true);
    trackStoreEvent({ type: 'add_to_cart', productId: product.id });
  }, []);

  const removeFromCart = useCallback((productId: number) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const updateQuantity = useCallback((productId: number, quantity: number) => {
    if (quantity < 1) return;
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.product.id !== productId) return item;
        const maxAllowed = getMaxAllowedQty(item.product);
        const capped = maxAllowed > 0 ? Math.min(maxAllowed, Math.floor(quantity)) : item.quantity;
        return { ...item, quantity: capped };
      }),
    );
  }, []);

  const clearCart = useCallback(() => setCartItems([]), []);

  const openCartDrawer = useCallback(() => {
    setDrawerInitialTab('cart');
    setIsCartDrawerOpen(true);
  }, []);

  const openOrdersDrawer = useCallback(() => {
    setDrawerInitialTab('orders');
    setIsCartDrawerOpen(true);
  }, []);

  const closeCartDrawer = useCallback(() => setIsCartDrawerOpen(false), []);

  const totalPrice = cartItems.reduce(
    (sum, item) => sum + getActiveUnitPrice(item.product) * item.quantity,
    0,
  );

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
