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
  const [repeatPassword, setRepeatPassword] = useState('');
  const [showOtpStep, setShowOtpStep] = useState(false);
  const [otp, setOtp] = useState('');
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
        repeatPassword: 'Repeat Password',
        repeatPasswordPlaceholder: 'Repeat your password',
        passwordsDoNotMatch: 'Passwords do not match',
        loginBtn: 'Log In',
        registerBtn: 'Register',
        otpLabel: 'OTP Code',
        otpPlaceholder: 'Enter 6-digit code',
        verifyBtn: 'Verify OTP'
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
        repeatPassword: 'Повторите пароль',
        repeatPasswordPlaceholder: 'Повторите ваш пароль',
        passwordsDoNotMatch: 'Пароли не совпадают',
        loginBtn: 'Войти',
        registerBtn: 'Зарегистрироваться',
        otpLabel: 'OTP Код',
        otpPlaceholder: 'Введите 6-значный код',
        verifyBtn: 'Подтвердить'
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
        repeatPassword: 'Կրկնել գաղտնաբառը',
        repeatPasswordPlaceholder: 'Կրկնեք ձեր գաղտնաբառը',
        passwordsDoNotMatch: 'Գաղտնաբառերը չեն համընկնում',
        loginBtn: 'Մուտք գործել',
        registerBtn: 'Գրանցվել',
        otpLabel: 'OTP կոդ',
        otpPlaceholder: 'Մուտքագրեք 6-նիշանոց կոդ',
        verifyBtn: 'Հաստատել'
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
      } else if (!showOtpStep) {
        if (password !== repeatPassword) {
          setError(getTranslation('passwordsDoNotMatch'));
          setIsLoading(false);
          return;
        }

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/auth/register-request`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, repeatPassword })
        });

        const data = await res.json();
        if (res.ok) {
          setShowOtpStep(true);
        } else {
          setError(data.message || (data.message && Array.isArray(data.message) ? data.message[0] : 'Registration failed'));
        }
      } else {
        // OTP Step
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/auth/verify-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, code: otp })
        });

        const data = await res.json();
        if (res.ok && data.accessToken) {
          login(data.accessToken);
          onClose();
        } else {
          setError(data.message || 'OTP verification failed');
        }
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
            onClick={() => {
              setIsLogin(false);
              setShowOtpStep(false);
              setError(null);
            }}
          >
            {getTranslation('registerTab')}
          </span>
        </div>

        <h2 className={styles.title}>{isLogin ? getTranslation('welcome') : getTranslation('createAccount')}</h2>

        {error && <div className={styles.error}>{error}</div>}

        <form className={styles.form} onSubmit={handleSubmit}>
          {!showOtpStep && (
            <>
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

              {!isLogin && (
                <div className={styles.inputGroup}>
                  <label>{getTranslation('repeatPassword')}</label>
                  <input 
                    type="password" 
                    placeholder={getTranslation('repeatPasswordPlaceholder')} 
                    value={repeatPassword}
                    onChange={(e) => setRepeatPassword(e.target.value)}
                    required 
                  />
                </div>
              )}
            </>
          )}

          {showOtpStep && (
            <div className={styles.inputGroup}>
              <label>{getTranslation('otpLabel')}</label>
              <input 
                type="text" 
                placeholder={getTranslation('otpPlaceholder')} 
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required 
              />
            </div>
          )}

          <button type="submit" className={styles.submitBtn} disabled={isLoading}>
            {isLoading ? '...' : (
              showOtpStep ? getTranslation('verifyBtn') : (isLogin ? getTranslation('loginBtn') : getTranslation('registerBtn'))
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginModal;
