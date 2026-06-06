'use client';

import React, { useState } from 'react';
import styles from './LoginModal.module.css';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const { lang } = useLanguage();

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'en': {
        loginTab: 'Login',
        registerTab: 'Register',
        welcome: 'Welcome Back',
        createAccount: 'Create Account',
        email: 'Email',
        emailPlaceholder: 'Enter your email',
        password: 'Password',
        passwordPlaceholder: 'Enter your password',
        loginBtn: 'Log In',
        registerBtn: 'Register'
      },
      'ru': {
        loginTab: 'Вход',
        registerTab: 'Регистрация',
        welcome: 'С возвращением',
        createAccount: 'Создать аккаунт',
        email: 'Эл. почта',
        emailPlaceholder: 'Введите ваш email',
        password: 'Пароль',
        passwordPlaceholder: 'Введите ваш пароль',
        loginBtn: 'Войти',
        registerBtn: 'Зарегистрироваться'
      },
      'arm': {
        loginTab: 'Մուտք',
        registerTab: 'Գրանցում',
        welcome: 'Բարի վերադարձ',
        createAccount: 'Ստեղծել հաշիվ',
        email: 'Էլ․ փոստ',
        emailPlaceholder: 'Մուտքագրեք ձեր էլ․ փոստը',
        password: 'Գաղտնաբառ',
        passwordPlaceholder: 'Մուտքագրեք ձեր գաղտնաբառը',
        loginBtn: 'Մուտք գործել',
        registerBtn: 'Գրանցվել'
      }
    };
    return translations[lang]?.[key] || translations['en'][key];
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (isLogin) {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        
        const data = await res.json();
        
        if (res.ok && data.accessToken) {
          login(data.accessToken);
          onClose();
        } else {
          setError(data.message || 'Login failed');
        }
      } else {
        // Register flow placeholder
        setError('Please use the OTP registration flow coming soon.');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.closeBtn} onClick={onClose}>×</div>
        
        <div className={styles.tabs}>
          <span 
            className={`${styles.tab} ${isLogin ? styles.activeTab : ''}`}
            onClick={() => setIsLogin(true)}
          >
            {getTranslation('loginTab')}
          </span>
          <span 
            className={`${styles.tab} ${!isLogin ? styles.activeTab : ''}`}
            onClick={() => setIsLogin(false)}
          >
            {getTranslation('registerTab')}
          </span>
        </div>

        <h2 className={styles.title}>{isLogin ? getTranslation('welcome') : getTranslation('createAccount')}</h2>

        {error && <div className={styles.error}>{error}</div>}

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.inputGroup}>
            <label>{getTranslation('email')}</label>
            <input 
              type="email" 
              placeholder={getTranslation('emailPlaceholder')} 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required 
            />
          </div>
          <div className={styles.inputGroup}>
            <label>{getTranslation('password')}</label>
            <input 
              type="password" 
              placeholder={getTranslation('passwordPlaceholder')} 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required 
            />
          </div>

          <button type="submit" className={styles.submitBtn} disabled={isLoading}>
            {isLoading ? '...' : (isLogin ? getTranslation('loginBtn') : getTranslation('registerBtn'))}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginModal;
