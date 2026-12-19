'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Trash2,
  CheckCircle2,
  ShoppingBag,
  Package,
  Minus,
  Plus,
  User,
  Phone,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import styles from './CartDrawer.module.css';
import { useLanguage } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { translateCategory } from '@/utils/categoryTranslations';

const isImageUrl = (val: unknown): val is string =>
  typeof val === 'string' &&
  (val.startsWith('http') || val.startsWith('/') || val.startsWith('data:'));

const CartDrawer = () => {
  const { lang } = useLanguage();
  const {
    isCartDrawerOpen,
    drawerInitialTab,
    closeCartDrawer,
    cartItems,
    removeFromCart,
    updateQuantity,
    totalPrice,
    totalItems,
    clearCart,
  } = useCart();
  const { isAuthenticated, openLoginModal, userName } = useAuth();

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
      if (userName && !name) {
        setName(userName);
      }
    }
  }, [isCartDrawerOpen, drawerInitialTab, userName]);

  useEffect(() => {
    if (!isCartDrawerOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isCartDrawerOpen]);

  useEffect(() => {
    if (isCartDrawerOpen && activeTab === 'orders' && isAuthenticated) {
      fetchMyOrders();
    }
  }, [isCartDrawerOpen, activeTab, isAuthenticated]);

  const fetchMyOrders = async () => {
    setIsLoadingOrders(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/orders/me`,
        {
          credentials: 'include',
        },
      );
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
      en: {
        cart: 'Your Cart',
        orders: 'My Orders',
        items: 'items',
        item: 'item',
        empty: 'Your cart is empty',
        emptySub: 'Explore our curated makeup and skincare essentials to fill your bag.',
        exploreBtn: 'Explore Products',
        emptyOrders: 'No orders yet',
        emptyOrdersSub: 'Once you place an order, you can track its confirmation status here.',
        total: 'Total',
        savings: 'You save',
        checkout: 'Complete Order',
        submitting: 'Submitting...',
        name: 'Full Name',
        namePlaceholder: 'Your name',
        phone: 'Phone Number',
        phoneError:
          'Please provide a valid phone number; we will call you to confirm your order before processing.',
        successTitle: 'Order Submitted!',
        successMsg: 'We will call you shortly to confirm your order and arrange delivery.',
        continue: 'Continue Shopping',
        loading: 'Loading your orders...',
        orderError: 'An error occurred while submitting your order.',
        statusPENDING: 'Pending',
        statusAPPLIED: 'Confirmed',
        orderLabel: 'Order',
      },
      ru: {
        cart: 'Ваша корзина',
        orders: 'Мои заказы',
        items: 'шт.',
        item: 'шт.',
        empty: 'Ваша корзина пуста',
        emptySub: 'Откройте нашу коллекцию макияжа и ухода, чтобы добавить любимые средства.',
        exploreBtn: 'Перейти в каталог',
        emptyOrders: 'Заказов пока нет',
        emptyOrdersSub: 'После оформления заказа вы сможете отслеживать его статус здесь.',
        total: 'Итого',
        savings: 'Вы экономите',
        checkout: 'Оформить заказ',
        submitting: 'Отправка...',
        name: 'Полное имя',
        namePlaceholder: 'Ваше имя',
        phone: 'Номер телефона',
        phoneError:
          'Пожалуйста, введите корректный номер телефона; мы позвоним вам для подтверждения заказа.',
        successTitle: 'Заказ оформлен!',
        successMsg: 'Мы скоро позвоним вам для подтверждения заказа и доставки.',
        continue: 'Продолжить покупки',
        loading: 'Загрузка заказов...',
        orderError: 'Произошла ошибка при оформлении заказа.',
        statusPENDING: 'В обработке',
        statusAPPLIED: 'Подтверждён',
        orderLabel: 'Заказ',
      },
      arm: {
        cart: 'Ձեր զամբյուղը',
        orders: 'Իմ պատվերները',
        items: 'ապրանք',
        item: 'ապրանք',
        empty: 'Ձեր զամբյուղը դատարկ է',
        emptySub: 'Բացահայտեք մեր խնամքով ընտրված դիմահարդարման և խնամքի միջոցները։',
        exploreBtn: 'Դիտել ապրանքները',
        emptyOrders: 'Դեռ պատվերներ չկան',
        emptyOrdersSub: 'Պատվեր գրանցելուց հետո կարող եք հետևել կարգավիճակին այստեղ։',
        total: 'Ընդհանուր',
        savings: 'Խնայողություն',
        checkout: 'Հաստատել պատվերը',
        submitting: 'Ուղարկվում է...',
        name: 'Անուն Ազգանուն',
        namePlaceholder: 'Ձեր անունը',
        phone: 'Հեռախոսահամար',
        phoneError:
          'Խնդրում ենք մուտքագրել վավեր հեռախոսահամար, մենք կզանգահարենք ձեզ հաստատելու համար:',
        successTitle: 'Պատվերը Գրանցված է!',
        successMsg: 'Մենք շուտով կզանգահարենք ձեզ պատվերը և առաքումը հաստատելու համար:',
        continue: 'Շարունակել գնումները',
        loading: 'Բեռնվում է...',
        orderError: 'Պատվերը գրանցելիս սխալ է տեղի ունեցել։',
        statusPENDING: 'Սպասման մեջ',
        statusAPPLIED: 'Հաստատված',
        orderLabel: 'Պատվեր',
      },
    };
    return translations[lang]?.[key] || translations.en[key];
  };

  const validatePhone = (p: string) => {
    const phoneRegex = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{2,6}$/im;
    return phoneRegex.test(p);
  };

  const totalSavings = cartItems.reduce((sum, item) => {
    const orig = Number(item.product.price ?? 0);
    const disc =
      item.product.discountPrice !== undefined && item.product.discountPrice !== null
        ? Number(item.product.discountPrice)
        : orig;
    return disc < orig ? sum + (orig - disc) * item.quantity : sum;
  }, 0);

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
      const items = cartItems.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
      }));

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/orders`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            items,
            phone,
          }),
        },
      );

      if (!res.ok) {
        throw new Error('Failed to submit order');
      }

      setIsSuccess(true);
      clearCart();
      setPhone('');
      setName(userName || '');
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
            transition={{ duration: 0.24 }}
            onClick={handleClose}
          />
          <motion.aside
            className={styles.drawer}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            role="dialog"
            aria-modal="true"
            aria-label={getTranslation('cart')}
          >
            {/* Header */}
            <div className={styles.header}>
              <div className={styles.headerTitleGroup}>
                <span className={styles.headerIcon}>
                  {activeTab === 'cart' ? <ShoppingBag size={18} /> : <Package size={18} />}
                </span>
                <div>
                  <h2 className={styles.title}>
                    {activeTab === 'cart' ? getTranslation('cart') : getTranslation('orders')}
                  </h2>
                  {activeTab === 'cart' && totalItems > 0 && (
                    <span className={styles.subtitleCount}>
                      {totalItems} {totalItems === 1 ? getTranslation('item') : getTranslation('items')}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                className={styles.closeBtn}
                onClick={handleClose}
                aria-label="Close cart"
              >
                <X size={18} />
              </button>
            </div>

            {/* Segmented Pill Tabs */}
            <div className={styles.tabsWrapper}>
              <div className={styles.tabs}>
                <button
                  type="button"
                  className={`${styles.tab} ${activeTab === 'cart' ? styles.activeTab : ''}`}
                  onClick={() => {
                    setActiveTab('cart');
                    setIsSuccess(false);
                  }}
                >
                  {activeTab === 'cart' && (
                    <motion.span
                      layoutId="cartDrawerTabPill"
                      className={styles.tabPillBg}
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span className={styles.tabLabel}>
                    {getTranslation('cart')}
                    {totalItems > 0 && <span className={styles.tabBadge}>{totalItems}</span>}
                  </span>
                </button>

                <button
                  type="button"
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
                  {activeTab === 'orders' && (
                    <motion.span
                      layoutId="cartDrawerTabPill"
                      className={styles.tabPillBg}
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span className={styles.tabLabel}>{getTranslation('orders')}</span>
                </button>
              </div>
            </div>

            {/* Main Scroll Area */}
            <div className={styles.content}>
              <AnimatePresence mode="wait">
                {isSuccess ? (
                  <motion.div
                    key="success"
                    className={styles.successContainer}
                    initial={{ opacity: 0, scale: 0.94, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className={styles.successIconRing}>
                      <CheckCircle2 size={46} className={styles.successIcon} />
                    </div>
                    <h3>{getTranslation('successTitle')}</h3>
                    <p>{getTranslation('successMsg')}</p>
                    <button
                      type="button"
                      className={styles.primaryPillBtn}
                      onClick={handleClose}
                    >
                      {getTranslation('continue')}
                    </button>
                  </motion.div>
                ) : activeTab === 'cart' ? (
                  <motion.div
                    key="cartView"
                    className={styles.listStack}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                  >
                    {cartItems.length === 0 ? (
                      <div className={styles.emptyState}>
                        <div className={styles.emptyIconCircle}>
                          <ShoppingBag size={28} />
                        </div>
                        <h3 className={styles.emptyTitle}>{getTranslation('empty')}</h3>
                        <p className={styles.emptySub}>{getTranslation('emptySub')}</p>
                        <Link
                          href="/products"
                          className={styles.emptyCtaBtn}
                          onClick={handleClose}
                        >
                          <span>{getTranslation('exploreBtn')}</span>
                          <ArrowRight size={15} />
                        </Link>
                      </div>
                    ) : (
                      <AnimatePresence initial={false}>
                        {cartItems.map((item) => {
                          const origPrice = Number(item.product.price ?? 0);
                          const discPrice =
                            item.product.discountPrice !== undefined &&
                            item.product.discountPrice !== null
                              ? Number(item.product.discountPrice)
                              : undefined;
                          const hasDiscount = discPrice !== undefined && discPrice < origPrice;
                          const unitPrice = hasDiscount ? discPrice! : origPrice;
                          const rawImg = (item.product as any).image;
                          const media = rawImg || item.product.images?.[0] || '✨';

                          return (
                            <motion.div
                              key={item.product.id}
                              layout
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                              className={styles.cartItem}
                            >
                              <div className={styles.itemImagePlaceholder}>
                                {isImageUrl(media) ? (
                                  <img
                                    src={media}
                                    alt={
                                      item.product.name[lang as keyof typeof item.product.name] ||
                                      item.product.name.en
                                    }
                                    className={styles.itemImg}
                                  />
                                ) : (
                                  <span className={styles.itemEmoji}>{media}</span>
                                )}
                              </div>

                              <div className={styles.itemBody}>
                                <div className={styles.itemTopRow}>
                                  <div className={styles.itemTextGroup}>
                                    <span className={styles.itemCategory}>
                                      {translateCategory(item.product.category, lang)}
                                    </span>
                                    <h4 className={styles.itemName}>
                                      {item.product.name[lang as keyof typeof item.product.name] ||
                                        item.product.name.en}
                                    </h4>
                                  </div>
                                  <button
                                    type="button"
                                    className={styles.removeBtn}
                                    onClick={() => removeFromCart(item.product.id)}
                                    aria-label="Remove item"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>

                                <div className={styles.itemBottomRow}>
                                  <div className={styles.priceGroup}>
                                    <span
                                      className={
                                        hasDiscount ? styles.discountPrice : styles.itemPrice
                                      }
                                    >
                                      {(unitPrice * item.quantity).toLocaleString()} AMD
                                    </span>
                                    {hasDiscount && (
                                      <span className={styles.originalPrice}>
                                        {(origPrice * item.quantity).toLocaleString()} AMD
                                      </span>
                                    )}
                                  </div>

                                  <div className={styles.quantityControl}>
                                    <button
                                      type="button"
                                      className={styles.qtyBtn}
                                      onClick={() =>
                                        item.quantity > 1
                                          ? updateQuantity(item.product.id, item.quantity - 1)
                                          : removeFromCart(item.product.id)
                                      }
                                      aria-label="Decrease quantity"
                                    >
                                      <Minus size={12} />
                                    </button>
                                    <span className={styles.qtyCount}>{item.quantity}</span>
                                    <button
                                      type="button"
                                      className={styles.qtyBtn}
                                      onClick={() =>
                                        updateQuantity(item.product.id, item.quantity + 1)
                                      }
                                      aria-label="Increase quantity"
                                    >
                                      <Plus size={12} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="ordersView"
                    className={styles.listStack}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                  >
                    {isLoadingOrders ? (
                      <div className={styles.emptyState}>
                        <div className={styles.loadingSpinner} />
                        <p className={styles.emptySub}>{getTranslation('loading')}</p>
                      </div>
                    ) : myOrders.length === 0 ? (
                      <div className={styles.emptyState}>
                        <div className={styles.emptyIconCircle}>
                          <Package size={28} />
                        </div>
                        <h3 className={styles.emptyTitle}>{getTranslation('emptyOrders')}</h3>
                        <p className={styles.emptySub}>{getTranslation('emptyOrdersSub')}</p>
                      </div>
                    ) : (
                      myOrders.map((order) => (
                        <div key={order.id} className={styles.orderCard}>
                          <div className={styles.orderHeader}>
                            <div className={styles.orderMeta}>
                              <span className={styles.orderIdTag}>
                                {getTranslation('orderLabel')} #{String(order.id).slice(0, 6)}
                              </span>
                              <span className={styles.orderDate}>
                                {new Date(order.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <span
                              className={`${styles.orderStatus} ${
                                order.status === 'APPLIED'
                                  ? styles.statusAPPLIED
                                  : styles.statusPENDING
                              }`}
                            >
                              {order.status === 'APPLIED'
                                ? getTranslation('statusAPPLIED')
                                : getTranslation('statusPENDING')}
                            </span>
                          </div>

                          <div className={styles.orderItemsList}>
                            {order.items.map((item: any) => (
                              <div key={item.id} className={styles.orderItemRow}>
                                <span className={styles.orderQtyBadge}>{item.quantity}×</span>
                                <span className={styles.orderItemName}>
                                  {item.product.name[lang as keyof typeof item.product.name] ||
                                    item.product.name.en}
                                </span>
                              </div>
                            ))}
                          </div>

                          <div className={styles.orderFooterRow}>
                            <span className={styles.orderTotalLabel}>
                              {getTranslation('total')}
                            </span>
                            <span className={styles.orderTotal}>
                              {Number(order.total).toLocaleString()} AMD
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Checkout Footer */}
            {activeTab === 'cart' && cartItems.length > 0 && !isSuccess && (
              <div className={styles.footer}>
                <div className={styles.summaryBox}>
                  {totalSavings > 0 && (
                    <div className={styles.savingsRow}>
                      <span className={styles.savingsLabel}>
                        <Sparkles size={13} />
                        {getTranslation('savings')}
                      </span>
                      <span className={styles.savingsAmount}>
                        -{totalSavings.toLocaleString()} AMD
                      </span>
                    </div>
                  )}
                  <div className={styles.totalRow}>
                    <span className={styles.totalLabel}>{getTranslation('total')}</span>
                    <span className={styles.totalAmount}>
                      {totalPrice.toLocaleString()} AMD
                    </span>
                  </div>
                </div>

                <form className={styles.checkoutForm} onSubmit={handleCheckout}>
                  <div className={styles.inputRow}>
                    <div className={styles.inputGroup}>
                      <label>{getTranslation('name')}</label>
                      <div className={styles.inputFieldWrap}>
                        <User size={15} className={styles.inputIcon} />
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder={getTranslation('namePlaceholder')}
                        />
                      </div>
                    </div>

                    <div className={styles.inputGroup}>
                      <label>{getTranslation('phone')} *</label>
                      <div className={styles.inputFieldWrap}>
                        <Phone size={15} className={styles.inputIcon} />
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
                      </div>
                    </div>
                  </div>

                  {error && <span className={styles.errorText}>{error}</span>}

                  <motion.button
                    type="submit"
                    className={styles.checkoutBtn}
                    disabled={isSubmitting}
                    whileTap={!isSubmitting ? { scale: 0.985 } : undefined}
                  >
                    <span>
                      {isSubmitting ? getTranslation('submitting') : getTranslation('checkout')}
                    </span>
                    {!isSubmitting && <ArrowRight size={17} />}
                  </motion.button>
                </form>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};

export default CartDrawer;
