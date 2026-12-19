'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

function OAuthCallbackContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { refreshSession } = useAuth();
  const { lang } = useLanguage();

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const copy = (() => {
    switch (lang) {
      case 'arm':
        return {
          signingIn: 'Մուտք ենք գործում Google-ով...',
          cancelled: 'Google-ով մուտքը չեղարկվեց։',
          notConfigured: 'Google OAuth-ը դեռ կարգավորված չէ սերվերում։',
          failed: 'Չհաջողվեց ավարտել Google-ով մուտքը։ Փորձեք կրկին։',
          backHome: 'Վերադառնալ գլխավոր էջ',
        };
      case 'ru':
        return {
          signingIn: 'Выполняем вход через Google...',
          cancelled: 'Вход через Google был отменён.',
          notConfigured: 'Google OAuth ещё не настроен на сервере.',
          failed: 'Не удалось завершить вход через Google. Попробуйте снова.',
          backHome: 'Вернуться на главную',
        };
      default:
        return {
          signingIn: 'Completing Google sign-in...',
          cancelled: 'Google sign-in was cancelled.',
          notConfigured: 'Google OAuth is not configured on the server yet.',
          failed: 'Could not complete Google sign-in. Please try again.',
          backHome: 'Return to Store',
        };
    }
  })();

  useEffect(() => {
    const errorParam = searchParams.get('error');
    const ticket = searchParams.get('ticket');
    const returnTo = searchParams.get('returnTo') || '/';

    if (errorParam) {
      if (errorParam === 'oauth_cancelled') setErrorMsg(copy.cancelled);
      else if (errorParam === 'oauth_not_configured') setErrorMsg(copy.notConfigured);
      else setErrorMsg(copy.failed);
      return;
    }

    if (!ticket) {
      setErrorMsg(copy.failed);
      return;
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    fetch(`${apiUrl}/api/auth/oauth/exchange`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error('Exchange failed');
        }
        await refreshSession();
        const safeTarget =
          returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/';
        router.replace(safeTarget);
      })
      .catch(() => {
        setErrorMsg(copy.failed);
      });
  }, [searchParams, refreshSession, router, copy.cancelled, copy.failed, copy.notConfigured]);

  return (
    <div
      style={{
        minHeight: '80vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '8rem 1.5rem 4rem',
      }}
    >
      <div
        className="glass-modal"
        style={{
          maxWidth: '420px',
          width: '100%',
          padding: '2.5rem 2rem',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1.25rem',
        }}
      >
        {!errorMsg ? (
          <>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                border: '3px solid rgba(232, 122, 106, 0.25)',
                borderTopColor: '#e87a6a',
                animation: 'spin 0.9s linear infinite',
              }}
            />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            <p style={{ fontSize: '1rem', color: 'var(--foreground)', fontWeight: 500 }}>
              {copy.signingIn}
            </p>
          </>
        ) : (
          <>
            <p style={{ color: '#b83227', fontSize: '0.95rem', lineHeight: 1.5 }}>{errorMsg}</p>
            <Link
              href="/"
              style={{
                padding: '0.78rem 1.6rem',
                borderRadius: '9999px',
                background: 'linear-gradient(135deg, #e87a6a 0%, #d4655c 100%)',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.92rem',
              }}
            >
              {copy.backHome}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense fallback={<div style={{ padding: '10rem 2rem', textAlign: 'center' }}>...</div>}>
      <OAuthCallbackContent />
    </Suspense>
  );
}
