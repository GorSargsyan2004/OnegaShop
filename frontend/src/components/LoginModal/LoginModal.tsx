'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, ArrowLeft, X, CheckCircle2, Mail, Lock } from 'lucide-react';
import styles from './LoginModal.module.css';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ModalMode = 'login' | 'register' | 'register-otp' | 'forgot' | 'forgot-otp';

function extractErrorMessage(data: any, fallback: string): string {
  if (!data) return fallback;
  if (Array.isArray(data.message)) return String(data.message[0] || fallback);
  if (typeof data.message === 'string' && data.message.trim()) return data.message;
  return fallback;
}

function getPasswordStrength(pw: string): { score: number; level: 'weak' | 'fair' | 'good' | 'strong' } {
  if (!pw) return { score: 0, level: 'weak' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (pw.length < 8) score = Math.min(score, 1);

  if (score <= 1) return { score: 1, level: 'weak' };
  if (score === 2) return { score: 2, level: 'fair' };
  if (score === 3) return { score: 3, level: 'good' };
  return { score: 4, level: 'strong' };
}

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

const FacebookIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#1877F2"
      d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"
    />
  </svg>
);

const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  const pathname = usePathname();
  const { refreshSession } = useAuth();
  const { lang } = useLanguage();

  const [mode, setMode] = useState<ModalMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [googleEnabled, setGoogleEnabled] = useState<boolean>(true);
  const [facebookEnabled, setFacebookEnabled] = useState<boolean>(true);

  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  const otpCode = otpDigits.join('');

  useEffect(() => {
    if (!isOpen) return;
    fetch(`${apiUrl}/api/auth/providers`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.google === 'boolean') {
          setGoogleEnabled(data.google);
        }
        if (data && typeof data.facebook === 'boolean') {
          setFacebookEnabled(data.facebook);
        }
      })
      .catch(() => {});
  }, [isOpen, apiUrl]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (mode === 'register-otp' || mode === 'forgot-otp') {
      setTimeout(() => otpRefs.current[0]?.focus(), 80);
    }
  }, [mode]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setError(null);
        setSuccessMsg(null);
        setOtpDigits(['', '', '', '', '', '']);
        setPassword('');
        setRepeatPassword('');
        setMode('login');
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      en: {
        loginTab: 'Sign In',
        registerTab: 'Create Account',
        welcome: 'Welcome Back',
        createAccount: 'Join Onega',
        forgotTitle: 'Reset Password',
        verifyTitle: 'Verify Your Email',
        email: 'Email',
        emailPlaceholder: 'you@example.com',
        password: 'Password',
        newPassword: 'New Password',
        passwordPlaceholder: 'At least 8 characters',
        repeatPassword: 'Confirm Password',
        repeatPasswordPlaceholder: 'Repeat your password',
        passwordsDoNotMatch: 'Passwords do not match',
        passwordTooShort: 'Password must be at least 8 characters',
        otpIncomplete: 'Please enter the full 6-digit code',
        loginBtn: 'Sign In',
        registerBtn: 'Continue',
        sendResetBtn: 'Send Reset Code',
        resetBtn: 'Update Password',
        otpLabel: '6-Digit Verification Code',
        otpSentTo: 'We sent a 6-digit code to',
        verifyBtn: 'Verify & Continue',
        forgotLink: 'Forgot password?',
        backToLogin: 'Back to Sign In',
        back: 'Back',
        resend: 'Resend code',
        resendIn: 'Resend in',
        continueWithGoogle: 'Continue with Google',
        continueWithFacebook: 'Continue with Facebook',
        orEmail: 'or continue with email',
        googleNotConfigured: 'Google sign-in needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.',
        facebookNotConfigured: 'Facebook sign-in needs FACEBOOK_APP_ID and FACEBOOK_APP_SECRET in .env.',
        resetSuccess: 'Password updated! You can now sign in.',
        genericError: 'Something went wrong. Please try again.',
        strength_weak: 'Weak',
        strength_fair: 'Fair',
        strength_good: 'Good',
        strength_strong: 'Strong',
      },
      ru: {
        loginTab: 'Вход',
        registerTab: 'Регистрация',
        welcome: 'С возвращением',
        createAccount: 'Создать аккаунт',
        forgotTitle: 'Сброс пароля',
        verifyTitle: 'Подтверждение почты',
        email: 'Эл. почта',
        emailPlaceholder: 'you@example.com',
        password: 'Пароль',
        newPassword: 'Новый пароль',
        passwordPlaceholder: 'Минимум 8 символов',
        repeatPassword: 'Повторите пароль',
        repeatPasswordPlaceholder: 'Повторите пароль',
        passwordsDoNotMatch: 'Пароли не совпадают',
        passwordTooShort: 'Пароль должен содержать минимум 8 символов',
        otpIncomplete: 'Введите полный 6-значный код',
        loginBtn: 'Войти',
        registerBtn: 'Продолжить',
        sendResetBtn: 'Отправить код',
        resetBtn: 'Обновить пароль',
        otpLabel: '6-значный код подтверждения',
        otpSentTo: 'Мы отправили код на',
        verifyBtn: 'Подтвердить',
        forgotLink: 'Забыли пароль?',
        backToLogin: 'Вернуться ко входу',
        back: 'Назад',
        resend: 'Отправить снова',
        resendIn: 'Повторно через',
        continueWithGoogle: 'Продолжить с Google',
        continueWithFacebook: 'Продолжить с Facebook',
        orEmail: 'или по эл. почте',
        googleNotConfigured: 'Для входа через Google задайте GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET в .env.',
        facebookNotConfigured: 'Для входа через Facebook задайте FACEBOOK_APP_ID и FACEBOOK_APP_SECRET в .env.',
        resetSuccess: 'Пароль обновлён! Теперь вы можете войти.',
        genericError: 'Произошла ошибка. Попробуйте ещё раз.',
        strength_weak: 'Слабый',
        strength_fair: 'Средний',
        strength_good: 'Хороший',
        strength_strong: 'Надёжный',
      },
      arm: {
        loginTab: 'Մուտք',
        registerTab: 'Գրանցում',
        welcome: 'Բարի վերադարձ',
        createAccount: 'Ստեղծել հաշիվ',
        forgotTitle: 'Վերականգնել գաղտնաբառը',
        verifyTitle: 'Հաստատեք էլ․ փոստը',
        email: 'Էլ․ փոստ',
        emailPlaceholder: 'you@example.com',
        password: 'Գաղտնաբառ',
        newPassword: 'Նոր գաղտնաբառ',
        passwordPlaceholder: 'Առնվազն 8 նիշ',
        repeatPassword: 'Կրկնել գաղտնաբառը',
        repeatPasswordPlaceholder: 'Կրկնեք գաղտնաբառը',
        passwordsDoNotMatch: 'Գաղտնաբառերը չեն համընկնում',
        passwordTooShort: 'Գաղտնաբառը պետք է լինի առնվազն 8 նիշ',
        otpIncomplete: 'Մուտքագրեք ամբողջ 6-նիշանոց կոդը',
        loginBtn: 'Մուտք գործել',
        registerBtn: 'Շարունակել',
        sendResetBtn: 'Ուղարկել կոդը',
        resetBtn: 'Թարմացնել գաղտնաբառը',
        otpLabel: '6-նիշանոց հաստատման կոդ',
        otpSentTo: 'Մենք 6-նիշանոց կոդ ենք ուղարկել',
        verifyBtn: 'Հաստատել',
        forgotLink: 'Մոռացե՞լ եք գաղտնաբառը',
        backToLogin: 'Վերադառնալ մուտք',
        back: 'Հետ',
        resend: 'Ուղարկել կրկին',
        resendIn: 'Կրկին ուղարկել՝',
        continueWithGoogle: 'Շարունակել Google-ով',
        continueWithFacebook: 'Շարունակել Facebook-ով',
        orEmail: 'կամ էլ․ փոստով',
        googleNotConfigured: 'Google-ով մուտքի համար ավելացրեք GOOGLE_CLIENT_ID և GOOGLE_CLIENT_SECRET .env ֆայլում։',
        facebookNotConfigured: 'Facebook-ով մուտքի համար ավելացրեք FACEBOOK_APP_ID և FACEBOOK_APP_SECRET .env ֆայլում։',
        resetSuccess: 'Գաղտնաբառը թարմացվեց։ Այժմ կարող եք մուտք գործել։',
        genericError: 'Սխալ է տեղի ունեցել։ Խնդրում ենք փորձել կրկին։',
        strength_weak: 'Թույլ',
        strength_fair: 'Միջին',
        strength_good: 'Լավ',
        strength_strong: 'Ամուր',
      },
    };
    return translations[lang]?.[key] || translations.en[key];
  };

  const resetOtp = () => setOtpDigits(['', '', '', '', '', '']);

  const switchMode = (next: ModalMode) => {
    setMode(next);
    setError(null);
    setSuccessMsg(null);
    resetOtp();
  };

  const handleClose = () => {
    setError(null);
    setSuccessMsg(null);
    resetOtp();
    setPassword('');
    setRepeatPassword('');
    setMode('login');
    onClose();
  };

  const handleOtpChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      // Handle pasted or autofilled multi-digit code
      const next = [...otpDigits];
      for (let i = 0; i < 6 && i < cleaned.length; i++) {
        next[i] = cleaned[i];
      }
      setOtpDigits(next);
      const targetIdx = Math.min(cleaned.length, 5);
      otpRefs.current[targetIdx]?.focus();
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleGoogleOAuth = () => {
    setError(null);
    if (!googleEnabled) {
      setError(getTranslation('googleNotConfigured'));
      return;
    }
    const returnTo = encodeURIComponent(pathname || '/');
    window.location.href = `${apiUrl}/api/auth/google?returnTo=${returnTo}`;
  };

  const handleFacebookOAuth = () => {
    setError(null);
    if (!facebookEnabled) {
      setError(getTranslation('facebookNotConfigured'));
      return;
    }
    const returnTo = encodeURIComponent(pathname || '/');
    window.location.href = `${apiUrl}/api/auth/facebook?returnTo=${returnTo}`;
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isLoading) return;
    setError(null);
    setIsLoading(true);
    try {
      if (mode === 'register-otp') {
        const res = await fetch(`${apiUrl}/api/auth/register-request`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password, repeatPassword }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(extractErrorMessage(data, getTranslation('genericError')));
        } else {
          setResendCooldown(60);
        }
      } else if (mode === 'forgot-otp') {
        const res = await fetch(`${apiUrl}/api/auth/forgot-password`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim() }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(extractErrorMessage(data, getTranslation('genericError')));
        } else {
          setResendCooldown(60);
        }
      }
    } catch {
      setError(getTranslation('genericError'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      if (mode === 'login') {
        const res = await fetch(`${apiUrl}/api/auth/login`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        const data = await res.json();
        if (res.ok) {
          await refreshSession();
          handleClose();
        } else {
          setError(extractErrorMessage(data, 'Login failed'));
        }
      } else if (mode === 'register') {
        if (password.length < 8) {
          setError(getTranslation('passwordTooShort'));
          setIsLoading(false);
          return;
        }
        if (password !== repeatPassword) {
          setError(getTranslation('passwordsDoNotMatch'));
          setIsLoading(false);
          return;
        }
        const res = await fetch(`${apiUrl}/api/auth/register-request`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password, repeatPassword }),
        });
        const data = await res.json();
        if (res.ok) {
          resetOtp();
          setMode('register-otp');
          setResendCooldown(60);
        } else {
          setError(extractErrorMessage(data, 'Registration failed'));
        }
      } else if (mode === 'register-otp') {
        if (otpCode.length !== 6) {
          setError(getTranslation('otpIncomplete'));
          setIsLoading(false);
          return;
        }
        const res = await fetch(`${apiUrl}/api/auth/verify-otp`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), code: otpCode }),
        });
        const data = await res.json();
        if (res.ok) {
          await refreshSession();
          handleClose();
        } else {
          setError(extractErrorMessage(data, 'OTP verification failed'));
        }
      } else if (mode === 'forgot') {
        const res = await fetch(`${apiUrl}/api/auth/forgot-password`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim() }),
        });
        const data = await res.json();
        if (res.ok) {
          resetOtp();
          setMode('forgot-otp');
          setPassword('');
          setResendCooldown(60);
        } else {
          setError(extractErrorMessage(data, getTranslation('genericError')));
        }
      } else if (mode === 'forgot-otp') {
        if (otpCode.length !== 6) {
          setError(getTranslation('otpIncomplete'));
          setIsLoading(false);
          return;
        }
        if (password.length < 8) {
          setError(getTranslation('passwordTooShort'));
          setIsLoading(false);
          return;
        }
        const res = await fetch(`${apiUrl}/api/auth/reset-password`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            code: otpCode,
            newPassword: password,
          }),
        });
        const data = await res.json();
        if (res.ok) {
          setMode('login');
          setPassword('');
          resetOtp();
          setSuccessMsg(getTranslation('resetSuccess'));
        } else {
          setError(extractErrorMessage(data, getTranslation('genericError')));
        }
      }
    } catch {
      setError(getTranslation('genericError'));
    } finally {
      setIsLoading(false);
    }
  };

  const modalTitle = (() => {
    if (mode === 'login') return getTranslation('welcome');
    if (mode === 'register') return getTranslation('createAccount');
    if (mode === 'register-otp') return getTranslation('verifyTitle');
    return getTranslation('forgotTitle');
  })();

  const submitLabel = (() => {
    if (isLoading) return '...';
    if (mode === 'login') return getTranslation('loginBtn');
    if (mode === 'register') return getTranslation('registerBtn');
    if (mode === 'register-otp') return getTranslation('verifyBtn');
    if (mode === 'forgot') return getTranslation('sendResetBtn');
    return getTranslation('resetBtn');
  })();

  const showPrimaryTabs = mode === 'login' || mode === 'register';
  const showStrength = (mode === 'register' || mode === 'forgot-otp') && password.length > 0;
  const strength = getPasswordStrength(password);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="login-modal-overlay"
          className={styles.overlay}
          style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
          onClick={handleClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className={styles.modal}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
          >
            <button type="button" className={styles.closeBtn} onClick={handleClose} aria-label="Close">
              <X size={18} />
            </button>

            {showPrimaryTabs ? (
              <div className={styles.segmentedTabs}>
                <button
                  type="button"
                  className={`${styles.segmentedTab} ${mode === 'login' ? styles.segmentedTabActive : ''}`}
                  onClick={() => switchMode('login')}
                >
                  {getTranslation('loginTab')}
                </button>
                <button
                  type="button"
                  className={`${styles.segmentedTab} ${mode === 'register' ? styles.segmentedTabActive : ''}`}
                  onClick={() => switchMode('register')}
                >
                  {getTranslation('registerTab')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                className={styles.backLink}
                onClick={() => switchMode(mode === 'register-otp' ? 'register' : 'login')}
              >
                <ArrowLeft size={15} />
                <span>
                  {mode === 'register-otp' ? getTranslation('back') : getTranslation('backToLogin')}
                </span>
              </button>
            )}

            <h2 className={styles.title}>{modalTitle}</h2>

            {successMsg && (
              <div className={styles.success}>
                <CheckCircle2 size={16} />
                <span>{successMsg}</span>
              </div>
            )}

            {error && <div className={styles.error}>{error}</div>}

            {showPrimaryTabs && (
              <>
                <div className={styles.socialButtons}>
                  <button
                    type="button"
                    className={styles.googleBtn}
                    onClick={handleGoogleOAuth}
                    disabled={isLoading}
                  >
                    <GoogleIcon />
                    <span>{getTranslation('continueWithGoogle')}</span>
                  </button>

                  <button
                    type="button"
                    className={styles.googleBtn}
                    onClick={handleFacebookOAuth}
                    disabled={isLoading}
                  >
                    <FacebookIcon />
                    <span>{getTranslation('continueWithFacebook')}</span>
                  </button>
                </div>

                <div className={styles.divider}>
                  <span>{getTranslation('orEmail')}</span>
                </div>
              </>
            )}

            {(mode === 'register-otp' || mode === 'forgot-otp') && (
              <p className={styles.otpHint}>
                {getTranslation('otpSentTo')} <strong>{email}</strong>
              </p>
            )}

            <form className={styles.form} onSubmit={handleSubmit}>
              {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
                <div className={styles.inputGroup}>
                  <label>{getTranslation('email')}</label>
                  <div className={styles.inputWrap}>
                    <Mail size={16} className={styles.inputIcon} />
                    <input
                      type="email"
                      placeholder={getTranslation('emailPlaceholder')}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>
              )}

              {(mode === 'register-otp' || mode === 'forgot-otp') && (
                <div className={styles.inputGroup}>
                  <label>{getTranslation('otpLabel')}</label>
                  <div className={styles.otpBoxes} role="group" aria-label={getTranslation('otpLabel')}>
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        onPaste={handleOtpPaste}
                        className={`${styles.otpBox} ${digit ? styles.otpBoxFilled : ''}`}
                        aria-label={`Digit ${idx + 1}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {(mode === 'login' || mode === 'register' || mode === 'forgot-otp') && (
                <div className={styles.inputGroup}>
                  <div className={styles.labelRow}>
                    <label>
                      {mode === 'forgot-otp'
                        ? getTranslation('newPassword')
                        : getTranslation('password')}
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        className={styles.inlineLink}
                        onClick={() => switchMode('forgot')}
                      >
                        {getTranslation('forgotLink')}
                      </button>
                    )}
                  </div>
                  <div className={styles.inputWrap}>
                    <Lock size={16} className={styles.inputIcon} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder={getTranslation('passwordPlaceholder')}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      minLength={mode === 'login' ? 1 : 8}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      required
                    />
                    <button
                      type="button"
                      className={styles.eyeBtn}
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  {showStrength && (
                    <div className={styles.strengthWrap}>
                      <div className={styles.strengthTrack}>
                        {[1, 2, 3, 4].map((seg) => (
                          <span
                            key={seg}
                            className={`${styles.strengthSegment} ${
                              seg <= strength.score ? styles[`strength_${strength.level}`] : ''
                            }`}
                          />
                        ))}
                      </div>
                      <span className={`${styles.strengthLabel} ${styles[`strengthText_${strength.level}`]}`}>
                        {getTranslation(`strength_${strength.level}`)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {mode === 'register' && (
                <div className={styles.inputGroup}>
                  <label>{getTranslation('repeatPassword')}</label>
                  <div className={styles.inputWrap}>
                    <Lock size={16} className={styles.inputIcon} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder={getTranslation('repeatPasswordPlaceholder')}
                      value={repeatPassword}
                      onChange={(e) => setRepeatPassword(e.target.value)}
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />
                  </div>
                </div>
              )}

              <button type="submit" className={styles.submitBtn} disabled={isLoading}>
                {submitLabel}
              </button>

              {(mode === 'register-otp' || mode === 'forgot-otp') && (
                <div className={styles.resendRow}>
                  <button
                    type="button"
                    className={styles.inlineLink}
                    disabled={resendCooldown > 0 || isLoading}
                    onClick={handleResendOtp}
                  >
                    {resendCooldown > 0
                      ? `${getTranslation('resendIn')} ${resendCooldown}s`
                      : getTranslation('resend')}
                  </button>
                </div>
              )}
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LoginModal;
