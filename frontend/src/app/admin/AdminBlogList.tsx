'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Edit2, Trash2, Plus, X, ImageOff } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { normalizeLang } from '@/utils/categoryTranslations';
import { isMediaUrl, resolveMediaUrl } from '@/utils/mediaUrl';
import { useAdminText, extractApiError } from './adminI18n';
import AdminBlogForm from './AdminBlogForm';
import AdminConfirmModal from './AdminConfirmModal';
import styles from './admin.module.css';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export default function AdminBlogList({
  onDataChange,
  onNotify,
}: {
  onDataChange?: () => void;
  onNotify?: (message: string, type: 'success' | 'error') => void;
}) {
  const { lang } = useLanguage();
  const safeLang = normalizeLang(lang);
  const t = useAdminText(lang);
  const { isAuthenticated } = useAuth();

  const [blogs, setBlogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingBlog, setEditingBlog] = useState<any | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchBlogs = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/blogs`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setBlogs(Array.isArray(data) ? data : []);
        setError(null);
      } else {
        setError('Failed to fetch blog posts.');
      }
    } catch {
      setError('An error occurred while fetching blog posts.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchBlogs();
    }
  }, [isAuthenticated]);

  const confirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/blogs/${deleteTarget.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        setBlogs((prev) => prev.filter((b) => b.id !== deleteTarget.id));
        onNotify?.(t('blogDeleted'), 'success');
        onDataChange?.();
      } else {
        const data = await res.json().catch(() => ({}));
        onNotify?.(extractApiError(data, 'Failed to delete blog post.'), 'error');
      }
    } catch {
      onNotify?.('Error deleting blog post.', 'error');
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleEdit = (blog: any) => {
    setEditingBlog(blog);
    setIsFormOpen(true);
  };

  if (isLoading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#7c645c' }}>
        {t('loadingBlogs')}
      </div>
    );
  }
  if (error) return <div className={styles.errorText}>{error}</div>;

  return (
    <div>
      <div className={styles.sectionToolbar}>
        <h2 className={styles.sectionHeading}>{t('blogHeading')}</h2>
        <div className={styles.toolbarActions}>
          <button
            type="button"
            className={isFormOpen ? styles.secondaryBtn : styles.primaryBtn}
            onClick={() => {
              setEditingBlog(null);
              setIsFormOpen((prev) => !prev);
            }}
          >
            {isFormOpen ? (
              <>
                <X size={16} /> {t('cancel')}
              </>
            ) : (
              <>
                <Plus size={16} /> {t('newPost')}
              </>
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isFormOpen && (
          <motion.div
            key="blog-form-drawer"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className={styles.subGlassPanel}
          >
            <h3
              className={styles.sectionHeading}
              style={{ fontSize: '1.3rem', marginBottom: '1rem' }}
            >
              {editingBlog ? t('editPost') : t('newPost')}
            </h3>
            <AdminBlogForm
              initialData={editingBlog}
              onNotify={onNotify}
              onSuccess={() => {
                setIsFormOpen(false);
                setEditingBlog(null);
                fetchBlogs();
                onDataChange?.();
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className={styles.tableContainer}>
        <table className={styles.dataTable}>
          <thead>
            <tr>
              <th>{t('mainImage')}</th>
              <th>{t('blogTitle')}</th>
              <th>{t('date')}</th>
              <th>{t('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {blogs.map((blog) => {
              const cover = blog.images?.[0];
              return (
                <tr key={blog.id}>
                  <td>
                    <div
                      className={styles.productThumbCell}
                      style={{ width: 64, height: 46 }}
                    >
                      {cover ? (
                        isMediaUrl(cover) ? (
                          <img
                            src={resolveMediaUrl(cover)}
                            alt="cover"
                            className={styles.productThumbImg}
                          />
                        ) : (
                          <span style={{ fontSize: '1.5rem' }}>{cover}</span>
                        )
                      ) : (
                        <ImageOff size={16} color="#b59d95" />
                      )}
                    </div>
                  </td>
                  <td>
                    <span className={styles.productNamePrimary}>
                      {blog.title?.[safeLang] || blog.title?.en}
                    </span>
                    {(blog.subtitle?.[safeLang] || blog.subtitle?.en) && (
                      <span className={styles.productMetaSub}>
                        {blog.subtitle?.[safeLang] || blog.subtitle?.en}
                      </span>
                    )}
                  </td>
                  <td style={{ color: '#7c645c', whiteSpace: 'nowrap' }}>
                    {new Date(blog.date).toLocaleDateString()}
                  </td>
                  <td>
                    <div className={styles.rowActions}>
                      <button
                        type="button"
                        className={styles.actionBtn}
                        onClick={() => handleEdit(blog)}
                      >
                        <Edit2 size={14} /> {t('edit')}
                      </button>
                      <button
                        type="button"
                        className={styles.actionDangerBtn}
                        onClick={() => setDeleteTarget(blog)}
                      >
                        <Trash2 size={14} /> {t('delete')}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {blogs.length === 0 && (
              <tr>
                <td colSpan={4} className={styles.emptyCell}>
                  {t('noBlogs')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AdminConfirmModal
        isOpen={Boolean(deleteTarget)}
        title={t('deleteBlogTitle')}
        message={
          deleteTarget
            ? `${deleteTarget.title?.[safeLang] || deleteTarget.title?.en} — ${t('deleteBlogMsg')}`
            : t('deleteBlogMsg')
        }
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        danger
        isBusy={isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
