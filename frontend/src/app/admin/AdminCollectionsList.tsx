'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Edit2, Trash2, Plus, X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { normalizeLang } from '@/utils/categoryTranslations';
import { useAdminText, extractApiError } from './adminI18n';
import AdminCollectionForm from './AdminCollectionForm';
import AdminConfirmModal from './AdminConfirmModal';
import styles from './admin.module.css';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export default function AdminCollectionsList({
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

  const [collections, setCollections] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingCollection, setEditingCollection] = useState<any | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCollections = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/collections`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setCollections(Array.isArray(data) ? data : []);
        setError(null);
      } else {
        setError('Failed to fetch collections.');
      }
    } catch {
      setError('An error occurred while fetching collections.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchCollections();
    }
  }, [isAuthenticated]);

  const confirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/collections/${deleteTarget.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        setCollections((prev) => prev.filter((c) => c.id !== deleteTarget.id));
        onNotify?.(t('collectionDeleted'), 'success');
        onDataChange?.();
      } else {
        const data = await res.json().catch(() => ({}));
        onNotify?.(extractApiError(data, 'Failed to delete collection.'), 'error');
      }
    } catch {
      onNotify?.('Error deleting collection.', 'error');
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleEdit = (collection: any) => {
    setEditingCollection(collection);
    setIsFormOpen(true);
  };

  if (isLoading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#7c645c' }}>
        {t('loadingCollections')}
      </div>
    );
  }
  if (error) return <div className={styles.errorText}>{error}</div>;

  return (
    <div>
      <div className={styles.sectionToolbar}>
        <h2 className={styles.sectionHeading}>{t('collectionsHeading')}</h2>
        <div className={styles.toolbarActions}>
          <button
            type="button"
            className={isFormOpen ? styles.secondaryBtn : styles.primaryBtn}
            onClick={() => {
              setEditingCollection(null);
              setIsFormOpen((prev) => !prev);
            }}
          >
            {isFormOpen ? (
              <>
                <X size={16} /> {t('cancel')}
              </>
            ) : (
              <>
                <Plus size={16} /> {t('newCollection')}
              </>
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isFormOpen && (
          <motion.div
            key="collection-form-drawer"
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
              {editingCollection ? t('editCollection') : t('newCollection')}
            </h3>
            <AdminCollectionForm
              initialData={editingCollection}
              onNotify={onNotify}
              onSuccess={() => {
                setIsFormOpen(false);
                setEditingCollection(null);
                fetchCollections();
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
              <th>{t('collectionTitle')}</th>
              <th>{t('slug')}</th>
              <th>{t('productsCount')}</th>
              <th>{t('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {collections.map((col) => (
              <tr key={col.id}>
                <td className={styles.productNamePrimary}>
                  {col.title?.[safeLang] || col.title?.en}
                </td>
                <td style={{ color: '#7c645c', fontFamily: 'monospace' }}>{col.handle}</td>
                <td>
                  <span className={styles.tabBadge}>{col.products?.length || 0}</span>
                </td>
                <td>
                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={() => handleEdit(col)}
                    >
                      <Edit2 size={14} /> {t('edit')}
                    </button>
                    <button
                      type="button"
                      className={styles.actionDangerBtn}
                      onClick={() => setDeleteTarget(col)}
                    >
                      <Trash2 size={14} /> {t('delete')}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {collections.length === 0 && (
              <tr>
                <td colSpan={4} className={styles.emptyCell}>
                  {t('noCollections')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AdminConfirmModal
        isOpen={Boolean(deleteTarget)}
        title={t('deleteCollectionTitle')}
        message={
          deleteTarget
            ? `${deleteTarget.title?.[safeLang] || deleteTarget.title?.en} — ${t('deleteCollectionMsg')}`
            : t('deleteCollectionMsg')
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
