'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { trackStoreEvent } from '@/utils/analytics';

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const { lang } = useLanguage();
  const initialReferrerSentRef = useRef(false);

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin') || pathname.startsWith('/auth/callback')) {
      return;
    }

    const safeLang: 'en' | 'ru' | 'arm' =
      lang === 'arm' || lang === 'ru' ? lang : 'en';

    const referrer = !initialReferrerSentRef.current
      ? typeof document !== 'undefined'
        ? document.referrer || undefined
        : undefined
      : undefined;
    initialReferrerSentRef.current = true;

    trackStoreEvent({
      type: 'page_view',
      path: pathname,
      lang: safeLang,
      referrer,
    });
  }, [pathname, lang]);

  return null;
}
