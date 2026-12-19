'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './Header.module.css';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { Heart, User, ShoppingBag } from 'lucide-react';
import MegaMenu from '../MegaMenu/MegaMenu';

const Header = () => {
  const { lang, setLang } = useLanguage();
  const pathname = usePathname();
  const {
    isAuthenticated,
    openLoginModal,
    logout,
    openFavoritesDrawer,
    userEmail,
    userName,
    userAvatar,
  } = useAuth();
  const { openCartDrawer, totalItems } = useCart();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 70);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const languages = [
    { code: 'arm', label: '🇦🇲 arm' },
    { code: 'en', label: '🇺🇸 en' },
    { code: 'ru', label: '🇷🇺 ru' },
  ];

  const handleFavoritesClick = () => {
    if (isAuthenticated) {
      openFavoritesDrawer();
    } else {
      openLoginModal();
    }
  };

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'en': {
        brands: 'Brands',
        makeup: 'Makeup',
        care: 'Care',
        men: 'Men',
        hair: 'Hair',
        fragrance: 'Fragrance',
        new: 'New',
        sub1: 'Subcategory 1',
        sub2: 'Subcategory 2',
        sub3: 'Subcategory 3',
        login: 'Log in',
        logout: 'Log out'
      },
      'ru': {
        brands: 'Бренды',
        makeup: 'Макияж',
        care: 'Уход',
        men: 'Мужчинам',
        hair: 'Волосы',
        fragrance: 'Парфюмерия',
        new: 'Новинки',
        sub1: 'Подкатегория 1',
        sub2: 'Подкатегория 2',
        sub3: 'Подкатегория 3',
        login: 'Войти',
        logout: 'Выйти'
      },
      'arm': {
        brands: 'Բրենդներ',
        makeup: 'Դիմահարդարում',
        care: 'Խնամք',
        men: 'Տղամարդկանց',
        hair: 'Մազեր',
        fragrance: 'Օծանելիք',
        new: 'Նորույթներ',
        sub1: 'Ենթակատեգորիա 1',
        sub2: 'Ենթակատեգորիա 2',
        sub3: 'Ենթակատեգորիա 3',
        login: 'Մուտք',
        logout: 'Ելք'
      }
    };
    return translations[lang]?.[key] || translations['en'][key];
  };

  return (
    <header className={`${styles.header} ${isScrolled ? styles.headerScrolled : ''}`}>
      <div className={styles.leftSection}>
        <Link href="/" className={styles.logo}>
          <img src="/logo.png" alt="OnegaShop" className={styles.logoImage} />
        </Link>
      </div>

      <MegaMenu />

      <div className={styles.rightSection}>
        <button className={styles.iconBtn} onClick={handleFavoritesClick}>
          <Heart size={20} />
        </button>
        <button className={styles.iconBtn} onClick={openCartDrawer} style={{ position: 'relative' }}>
          <ShoppingBag size={20} />
          {totalItems > 0 && (
            <span className={styles.cartBadge}>{totalItems}</span>
          )}
        </button>

        {isAuthenticated ? (
          <>
            <div className={styles.userInfo} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem', color: '#5c4944' }}>
              {userAvatar ? (
                <img
                  src={userAvatar}
                  alt={userName || userEmail || 'User'}
                  referrerPolicy="no-referrer"
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '1px solid rgba(212, 175, 140, 0.6)',
                  }}
                />
              ) : (
                <button className={styles.iconBtn} type="button">
                  <User size={20} />
                </button>
              )}
              {(userName || userEmail) && (
                <span className={styles.userEmail}>{userName || userEmail}</span>
              )}
            </div>
            <button className={styles.loginBtn} onClick={logout}>
              {getTranslation('logout')}
            </button>
          </>
        ) : (
          <button 
            className={styles.loginBtn}
            onClick={openLoginModal}
          >
            {getTranslation('login')}
          </button>
        )}

        <div className={styles.languagePicker}>
          {languages.map((l) => (
            <span
              key={l.code}
              className={`${styles.langBtn} ${lang === l.code ? styles.activeLang : ''}`}
              onClick={() => setLang(l.code)}
            >
              {l.label}
            </span>
          ))}
        </div>
      </div>
    </header>
  );
};

export default Header;
