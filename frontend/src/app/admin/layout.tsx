'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAdminText } from './adminI18n';
import styles from './admin.module.css';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isAuthLoading, userRole } = useAuth();
  const { lang } = useLanguage();
  const t = useAdminText(lang);
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient || isAuthLoading) {
    return (
      <>
        <div className={styles.pageOverlay} />
        <div className={styles.loadingContainer}>
          <div className={styles.spinner} />
        </div>
      </>
    );
  }

  if (!isAuthenticated || userRole !== 'ADMIN') {
    return (
      <>
        <div className={styles.pageOverlay} />
        <div className={styles.forbiddenContainer}>
          <motion.div
            className={styles.forbiddenCard}
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={styles.forbiddenIcon}>
              <ShieldAlert size={28} />
            </div>
            <h1>{t('forbiddenTitle')}</h1>
            <p>{t('forbiddenMsg')}</p>
            <button
              type="button"
              onClick={() => router.push('/')}
              className={styles.primaryBtn}
            >
              <ArrowLeft size={16} />
              {t('returnStore')}
            </button>
          </motion.div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className={styles.pageOverlay} />
      <div className={styles.adminLayout}>{children}</div>
    </>
  );
}
