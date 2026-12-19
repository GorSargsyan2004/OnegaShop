'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import styles from './admin.module.css';
import { motion } from 'framer-motion';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isAuthLoading, userRole } = useAuth();
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient || isAuthLoading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner}></div>
      </div>
    );
  }

  if (!isAuthenticated || userRole !== 'ADMIN') {
    return (
      <div className={styles.forbiddenContainer}>
        <motion.div 
          className={styles.forbiddenCard}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <h1>403 Forbidden</h1>
          <p>You do not have permission to access the admin dashboard.</p>
          <button onClick={() => router.push('/')} className={styles.backBtn}>
            Return to Store
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={styles.adminLayout}>
      {children}
    </div>
  );
}
