'use client';

import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import styles from './admin.module.css';

interface AdminConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  isBusy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function AdminConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel,
  danger = true,
  isBusy = false,
  onConfirm,
  onCancel,
}: AdminConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) onCancel();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, isBusy, onCancel]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="admin-confirm-overlay"
          className={styles.modalOverlay}
          style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={{ duration: 0.2 }}
          onClick={() => !isBusy && onCancel()}
        >
          <motion.div
            className={styles.confirmModal}
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <button
              type="button"
              className={styles.modalCloseBtn}
              onClick={onCancel}
              disabled={isBusy}
              aria-label="Close"
            >
              <X size={16} />
            </button>

            <div className={styles.confirmIconCircle}>
              <AlertTriangle size={24} />
            </div>
            <h3 className={styles.confirmTitle}>{title}</h3>
            <p className={styles.confirmMessage}>{message}</p>

            <div className={styles.confirmActions}>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={onCancel}
                disabled={isBusy}
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                className={danger ? styles.dangerSolidBtn : styles.primaryBtn}
                onClick={onConfirm}
                disabled={isBusy}
              >
                {isBusy ? '...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
