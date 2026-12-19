'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Eye, EyeOff, ArrowLeft, X, CheckCircle2, Mail, Lock, KeyRound } from 'lucide-react';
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

const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  const pathname = usePathname();
  const { login } = useAuth();
  const { lang } = useLanguage();

  const [mode, setMode] = useState<ModalMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [googleEnabled, setGoogleEnabled] = useState<boolean>(true);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  useEffect(() => {
    if (!isOpen) return;
    fetch(`${apiUrl}/api/auth/providers`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.google === 'boolean') {
          setGoogleEnabled(data.google);
        }
      })
      .catch(() => {});
  }, [isOpen, apiUrl]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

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
        loginBtn: 'Sign In',
        registerBtn: 'Continue',
        sendResetBtn: 'Send Reset Code',
        resetBtn: 'Update Password',
        otpLabel: '6-Digit Verification Code',
        otpPlaceholder: '000000',
        otpSentTo: 'We sent a 6-digit code to',
        verifyBtn: 'Verify & Continue',
        forgotLink: 'Forgot password?',
        backToLogin: 'Back to Sign In',
        back: 'Back',
        resend: 'Resend code',
        resendIn: 'Resend in',
        continueWithGoogle: 'Continue with Google',
        orEmail: 'or continue with email',
        googleNotConfigured: 'Google sign-in needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.',
        resetSuccess: 'Password updated! You can now sign in.',
        genericError: 'Something went wrong. Please try again.',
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
        loginBtn: 'Войти',
        registerBtn: 'Продолжить',
        sendResetBtn: 'Отправить код',
        resetBtn: 'Обновить пароль',
        otpLabel: '6-значный код подтверждения',
        otpPlaceholder: '000000',
        otpSentTo: 'Мы отправили код на',
        verifyBtn: 'Подтвердить',
        forgotLink: 'Забыли пароль?',
        backToLogin: 'Вернуться ко входу',
        back: 'Назад',
        resend: 'Отправить снова',
        resendIn: 'Повторно через',
        continueWithGoogle: 'Продолжить с Google',
        orEmail: 'или по эл. почте',
        googleNotConfigured: 'Для входа через Google задайте GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET в .env.',
        resetSuccess: 'Пароль обновлён! Теперь вы можете войти.',
        genericError: 'Произошла ошибка. Попробуйте ещё раз.',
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
        loginBtn: 'Մուտք գործել',
        registerBtn: 'Շարունակել',
        sendResetBtn: 'Ուղարկել կոդը',
        resetBtn: 'Թարմացնել գաղտնաբառը',
        otpLabel: '6-նիշանոց հաստատման կոդ',
        otpPlaceholder: '000000',
        otpSentTo: 'Մենք 6-նիշանոց կոդ ենք ուղարկել',
        verifyBtn: 'Հաստատել',
        forgotLink: 'Մոռացե՞լ եք գաղտնաբառը',
        backToLogin: 'Վերադառնալ մուտք',
        back: 'Հետ',
        resend: 'Ուղարկել կրկին',
        resendIn: 'Կրկին ուղարկել՝',
        continueWithGoogle: 'Շարունակել Google-ով',
        orEmail: 'կամ էլ․ փոստով',
        googleNotConfigured: 'Google-ով մուտքի համար ավելացրեք GOOGLE_CLIENT_ID և GOOGLE_CLIENT_SECRET .env ֆայլում։',
        resetSuccess: 'Գաղտնաբառը թարմացվեց։ Այժմ կարող եք մուտք գործել։',
        genericError: 'Սխալ է տեղի ունեցել։ Խնդրում ենք փորձել կրկին։',
      },
    };
    return translations[lang]?.[key] || translations.en[key];
  };

  if (!isOpen) return null;

  const switchMode = (next: ModalMode) => {
    setMode(next);
    setError(null);
    setSuccessMsg(null);
    setOtp('');
  };

  const handleClose = () => {
    setError(null);
    setSuccessMsg(null);
    setOtp('');
    setPassword('');
    setRepeatPassword('');
    setMode('login');
    onClose();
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

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isLoading) return;
    setError(null);
    setIsLoading(true);
    try {
      if (mode === 'register-otp') {
        const res = await fetch(`${apiUrl}/api/auth/register-request`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, repeatPassword }),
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
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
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
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        const data = await res.json();
        if (res.ok && data.accessToken) {
          login(data.accessToken);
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
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password, repeatPassword }),
        });
        const data = await res.json();
        if (res.ok) {
          setMode('register-otp');
          setResendCooldown(60);
        } else {
          setError(extractErrorMessage(data, 'Registration failed'));
        }
      } else if (mode === 'register-otp') {
        const res = await fetch(`${apiUrl}/api/auth/verify-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), code: otp.trim() }),
        });
        const data = await res.json();
        if (res.ok && data.accessToken) {
          login(data.accessToken);
          handleClose();
        } else {
          setError(extractErrorMessage(data, 'OTP verification failed'));
        }
      } else if (mode === 'forgot') {
        const res = await fetch(`${apiUrl}/api/auth/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim() }),
        });
        const data = await res.json();
        if (res.ok) {
          setMode('forgot-otp');
          setPassword('');
          setResendCooldown(60);
        } else {
          setError(extractErrorMessage(data, getTranslation('genericError')));
        }
      } else if (mode === 'forgot-otp') {
        if (password.length < 8) {
          setError(getTranslation('passwordTooShort'));
          setIsLoading(false);
          return;
        }
        const res = await fetch(`${apiUrl}/api/auth/reset-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            code: otp.trim(),
            newPassword: password,
          }),
        });
        const data = await res.json();
        if (res.ok) {
          setMode('login');
          setPassword('');
          setOtp('');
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

  return (
    <div className={styles.overlay} onClick={handleClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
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
            <span>{mode === 'register-otp' ? getTranslation('back') : getTranslation('backToLogin')}</span>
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
            <button
              type="button"
              className={styles.googleBtn}
              onClick={handleGoogleOAuth}
              disabled={isLoading}
            >
              <GoogleIcon />
              <span>{getTranslation('continueWithGoogle')}</span>
            </button>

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
              <div className={styles.inputWrap}>
                <KeyRound size={16} className={styles.inputIcon} />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder={getTranslation('otpPlaceholder')}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className={styles.otpInput}
                  required
                />
              </div>
            </div>
          )}

          {(mode === 'login' || mode === 'register' || mode === 'forgot-otp') && (
            <div className={styles.inputGroup}>
              <div className={styles.labelRow}>
                <label>
                  {mode === 'forgot-otp' ? getTranslation('newPassword') : getTranslation('password')}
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
      </div>
    </div>
  );
};

export default LoginModal;
