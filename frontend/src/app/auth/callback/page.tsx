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

  const providerParam = searchParams.get('provider');
  const providerName = providerParam === 'facebook' ? 'Facebook' : 'Google';

  const copy = (() => {
    switch (lang) {
      case 'arm':
        return {
          signingIn: `Մուտք ենք գործում ${providerName}-ով...`,
          cancelled: `${providerName}-ով մուտքը չեղարկվեց։`,
          notConfigured: `${providerName} OAuth-ը դեռ կարգավորված չէ սերվերում։`,
          noEmail: `${providerName} հաշիվը չի տրամադրել էլ․ փոստի հասցե։ Թույլատրեք էլ․ փոստի հասանելիությունը կամ մուտք գործեք էլ․ փոստով։`,
          failed: `Չհաջողվեց ավարտել ${providerName}-ով մուտքը։ Փորձեք կրկին։`,
          backHome: 'Վերադառնալ գլխավոր էջ',
        };
      case 'ru':
        return {
          signingIn: `Выполняем вход через ${providerName}...`,
          cancelled: `Вход через ${providerName} был отменён.`,
          notConfigured: `${providerName} OAuth ещё не настроен на сервере.`,
          noEmail: `Аккаунт ${providerName} не предоставил email. Разрешите доступ к почте или войдите по эл. почте.`,
          failed: `Не удалось завершить вход через ${providerName}. Попробуйте снова.`,
          backHome: 'Вернуться на главную',
        };
      default:
        return {
          signingIn: `Completing ${providerName} sign-in...`,
          cancelled: `${providerName} sign-in was cancelled.`,
          notConfigured: `${providerName} OAuth is not configured on the server yet.`,
          noEmail: `Your ${providerName} account did not share an email address. Please allow email access or sign in with email.`,
          failed: `Could not complete ${providerName} sign-in. Please try again.`,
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
      else if (errorParam === 'oauth_no_email') setErrorMsg(copy.noEmail);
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
  }, [
    searchParams,
    refreshSession,
    router,
    copy.cancelled,
    copy.failed,
    copy.noEmail,
    copy.notConfigured,
  ]);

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
                border: '3px solid rgba(var(--salmon-rgb), 0.25)',
                borderTopColor: 'var(--salmon)',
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
                background: 'linear-gradient(135deg, var(--salmon) 0%, var(--salmon-deep) 100%)',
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
