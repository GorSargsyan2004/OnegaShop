'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trash2, CheckCircle2 } from 'lucide-react';
import styles from './CartDrawer.module.css';
import { useLanguage } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

const CartDrawer = () => {
  const { lang } = useLanguage();
  const { isCartDrawerOpen, drawerInitialTab, closeCartDrawer, cartItems, removeFromCart, updateQuantity, totalPrice, clearCart } = useCart();
  const { isAuthenticated, openLoginModal } = useAuth();
  
  const [activeTab, setActiveTab] = useState<'cart' | 'orders'>('cart');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const [myOrders, setMyOrders] = useState<any[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);

  useEffect(() => {
    if (isCartDrawerOpen) {
      setActiveTab(drawerInitialTab);
    }
  }, [isCartDrawerOpen, drawerInitialTab]);

  useEffect(() => {
    if (isCartDrawerOpen && activeTab === 'orders' && isAuthenticated) {
      fetchMyOrders();
    }
  }, [isCartDrawerOpen, activeTab, isAuthenticated]);

  const fetchMyOrders = async () => {
    setIsLoadingOrders(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/orders/me`, {
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setMyOrders(data);
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'en': {
        cart: 'Your Cart',
        orders: 'My Orders',
        empty: 'Your cart is empty',
        emptyOrders: 'You have no orders yet.',
        total: 'Total',
        checkout: 'Checkout',
        name: 'Full Name',
        phone: 'Phone Number',
        phoneError: 'Please provide a valid phone number; we will call you to confirm your order before processing.',
        successTitle: 'Order Submitted!',
        successMsg: 'We will call you shortly to confirm your order.',
        continue: 'Continue Shopping',
        loading: 'Loading...',
        orderError: 'An error occurred while submitting your order.',
        statusPENDING: 'Pending',
        statusAPPLIED: 'Confirmed'
      },
      'ru': {
        cart: 'Ваша корзина',
        orders: 'Мои заказы',
        empty: 'Ваша корзина пуста',
        emptyOrders: 'У вас пока нет заказов.',
        total: 'Итого',
        checkout: 'Оформить заказ',
        name: 'Полное имя',
        phone: 'Номер телефона',
        phoneError: 'Пожалуйста, введите корректный номер телефона; мы позвоним вам для подтверждения заказа.',
        successTitle: 'Заказ оформлен!',
        successMsg: 'Мы скоро позвоним вам для подтверждения заказа.',
        continue: 'Продолжить покупки',
        loading: 'Загрузка...',
        orderError: 'Произошла ошибка при оформлении заказа.',
        statusPENDING: 'В обработке',
        statusAPPLIED: 'Подтверждён'
      },
      'arm': {
        cart: 'Ձեր զամբյուղը',
        orders: 'Իմ պատվերները',
        empty: 'Ձեր զամբյուղը դատարկ է',
        emptyOrders: 'Դուք դեռ պատվերներ չունեք:',
        total: 'Ընդհանուր',
        checkout: 'Գնել',
        name: 'Անուն Ազգանուն',
        phone: 'Հեռախոսահամար',
        phoneError: 'Խնդրում ենք մուտքագրել վավեր հեռախոսահամար, մենք կզանգահարենք ձեզ հաստատելու համար:',
        successTitle: 'Պատվերը Գրանցված է!',
        successMsg: 'Մենք շուտով կզանգահարենք ձեզ պատվերը հաստատելու համար:',
        continue: 'Շարունակել գնումները',
        loading: 'Բեռնվում է...',
        orderError: 'Պատվերը գրանցելիս սխալ է տեղի ունեցել։',
        statusPENDING: 'Սպասման մեջ',
        statusAPPLIED: 'Հաստատված'
      }
    };
    return translations[lang]?.[key] || translations['en'][key];
  };

  const validatePhone = (p: string) => {
    const phoneRegex = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{2,6}$/im;
    return phoneRegex.test(p);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isAuthenticated) {
      closeCartDrawer();
      openLoginModal();
      return;
    }

    if (!validatePhone(phone)) {
      setError(getTranslation('phoneError'));
      return;
    }
    
    setError('');
    setIsSubmitting(true);

    try {
      const items = cartItems.map(item => ({
        productId: item.product.id,
        quantity: item.quantity
      }));

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/orders`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          items,
          phone
        })
      });

      if (!res.ok) {
        throw new Error('Failed to submit order');
      }

      setIsSuccess(true);
      clearCart();
      setPhone('');
      setName('');
    } catch (err) {
      console.error(err);
      setError(getTranslation('orderError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    closeCartDrawer();
    setTimeout(() => {
      setIsSuccess(false);
      setActiveTab('cart');
    }, 300);
  };

  return (
    <AnimatePresence>
      {isCartDrawerOpen && (
        <>
          <motion.div
            className={styles.overlay}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />
          <motion.div
            className={styles.drawer}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          >
            <div className={styles.header}>
              <h2>{getTranslation('cart')}</h2>
              <button className={styles.closeBtn} onClick={handleClose}>
                <X size={24} />
              </button>
            </div>

            <div className={styles.tabs}>
              <button 
                className={`${styles.tab} ${activeTab === 'cart' ? styles.activeTab : ''}`}
                onClick={() => { setActiveTab('cart'); setIsSuccess(false); }}
              >
                {getTranslation('cart')}
              </button>
              <button 
                className={`${styles.tab} ${activeTab === 'orders' ? styles.activeTab : ''}`}
                onClick={() => { 
                  if (!isAuthenticated) {
                    closeCartDrawer();
                    openLoginModal();
                  } else {
                    setActiveTab('orders'); 
                  }
                }}
              >
                {getTranslation('orders')}
              </button>
            </div>

            <div className={styles.content}>
              <AnimatePresence mode="wait">
                {isSuccess ? (
                  <motion.div
                    key="success"
                    className={styles.successContainer}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <CheckCircle2 size={64} className={styles.successIcon} />
                    <h3>{getTranslation('successTitle')}</h3>
                    <p>{getTranslation('successMsg')}</p>
                    <button className={styles.checkoutBtn} onClick={handleClose}>
                      {getTranslation('continue')}
                    </button>
                  </motion.div>
                ) : activeTab === 'cart' ? (
                  <motion.div key="cartView" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    {cartItems.length === 0 ? (
                      <p className={styles.emptyMessage}>{getTranslation('empty')}</p>
                    ) : (
                      cartItems.map((item) => {
                        const hasDiscount = item.product.discountPrice && item.product.discountPrice < item.product.price;
                        return (
                          <div key={item.product.id} className={styles.cartItem}>
                            <div className={styles.itemImagePlaceholder}>
                              {((item.product as any).image && typeof (item.product as any).image === 'string' && ((item.product as any).image.startsWith('http') || (item.product as any).image.startsWith('/') || (item.product as any).image.startsWith('data:'))) ? (
                                <img src={(item.product as any).image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }} />
                              ) : (
                                <span style={{ fontSize: '24px' }}>
                                  {((item.product as any).image) ? (item.product as any).image : (item.product.images?.[0] || '🖼️')}
                                </span>
                              )}
                            </div>
                            <div className={styles.itemDetails}>
                              <h4 className={styles.itemName}>
                                {item.product.name[lang as keyof typeof item.product.name] || item.product.name.en}
                              </h4>
                              <div>
                                {hasDiscount && (
                                  <span className={styles.originalPrice}>{item.product.price.toLocaleString()} AMD</span>
                                )}
                                <span className={hasDiscount ? styles.discountPrice : styles.itemPrice}>
                                  {(item.product.discountPrice ?? item.product.price).toLocaleString()} AMD
                                </span>
                              </div>
                            </div>
                            <div className={styles.quantityControl}>
                              <button className={styles.qtyBtn} onClick={() => updateQuantity(item.product.id, item.quantity - 1)}>-</button>
                              <span>{item.quantity}</span>
                              <button className={styles.qtyBtn} onClick={() => updateQuantity(item.product.id, item.quantity + 1)}>+</button>
                            </div>
                            <button className={styles.removeBtn} onClick={() => removeFromCart(item.product.id)}>
                              <Trash2 size={18} />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </motion.div>
                ) : (
                  <motion.div key="ordersView" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    {isLoadingOrders ? (
                      <p className={styles.emptyMessage}>{getTranslation('loading')}</p>
                    ) : myOrders.length === 0 ? (
                      <p className={styles.emptyMessage}>{getTranslation('emptyOrders')}</p>
                    ) : (
                      myOrders.map(order => (
                        <div key={order.id} className={styles.orderCard}>
                          <div className={styles.orderHeader}>
                            <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                            <span className={`${styles.orderStatus} ${order.status === 'APPLIED' ? styles.statusAPPLIED : styles.statusPENDING}`}>
                              {order.status === 'APPLIED' ? getTranslation('statusAPPLIED') : getTranslation('statusPENDING')}
                            </span>
                          </div>
                          <div>
                            {order.items.map((item: any) => (
                              <div key={item.id} style={{ fontSize: '0.9rem', color: '#444', marginBottom: '0.2rem' }}>
                                {item.quantity}x {item.product.name[lang as keyof typeof item.product.name] || item.product.name.en}
                              </div>
                            ))}
                          </div>
                          <div className={styles.orderTotal}>
                            {Number(order.total).toLocaleString()} AMD
                          </div>
                        </div>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {activeTab === 'cart' && cartItems.length > 0 && !isSuccess && (
              <div className={styles.footer}>
                <div className={styles.totalRow}>
                  <span>{getTranslation('total')}:</span>
                  <div className={styles.totalPriceContainer}>
                    <span>{totalPrice.toLocaleString()} AMD</span>
                  </div>
                </div>
                
                <form className={styles.checkoutForm} onSubmit={handleCheckout}>
                  <div className={styles.inputGroup}>
                    <label>{getTranslation('name')}</label>
                    <input 
                      type="text" 
                      required 
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className={styles.inputGroup}>
                    <label>{getTranslation('phone')} *</label>
                    <input 
                      type="tel" 
                      required 
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="+374 __ ___ ___"
                    />
                    {error && <span className={styles.errorText}>{error}</span>}
                  </div>
                  <button type="submit" className={styles.checkoutBtn} disabled={isSubmitting}>
                    {isSubmitting ? '...' : getTranslation('checkout')}
                  </button>
                </form>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default CartDrawer;
