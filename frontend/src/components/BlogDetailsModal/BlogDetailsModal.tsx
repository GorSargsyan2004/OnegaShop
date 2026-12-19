'use client';

import React, { useEffect } from 'react';
import styles from './BlogDetailsModal.module.css';
import { useLanguage } from '@/context/LanguageContext';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface BlogDetailsModalProps {
  post: any | null;
  isOpen: boolean;
  onClose: () => void;
}

const BlogDetailsModal: React.FC<BlogDetailsModalProps> = ({ post, isOpen, onClose }) => {
  const { lang } = useLanguage();

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && post && (
        <motion.div
          key="blog-details-overlay"
          className={styles.overlay}
          style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className={styles.modal}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.22 }}
          >
            <button
              type="button"
              className={styles.closeButton}
              onClick={onClose}
              aria-label="Close"
            >
              <X size={24} />
            </button>

            <div className={styles.imageArea}>
              <span style={{ fontSize: '5rem' }}>{post.images?.[0] || '📝'}</span>
            </div>

            <div className={styles.contentArea}>
              <span className={styles.date}>
                {post.date ? new Date(post.date).toLocaleDateString() : ''}
              </span>
              <h2 className={styles.title}>
                {post.title?.[lang as keyof typeof post.title] || post.title?.en || ''}
              </h2>
              <div className={styles.fullContent}>
                {post.content?.[lang as keyof typeof post.content] || post.content?.en || ''}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default BlogDetailsModal;
