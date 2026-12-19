'use client';

import React, { useEffect, useState } from 'react';
import styles from './admin.module.css';
import { useLanguage } from '@/context/LanguageContext';
import { Edit2, Trash2, Plus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import AdminCollectionForm from './AdminCollectionForm';
import { motion, AnimatePresence } from 'framer-motion';

const getTranslations = (lang: string) => {
  const t: Record<string, any> = {
    'en': { title: 'Featured Collections', newCol: 'Add Collection', colTitle: 'Title', slug: 'Handle (Slug)', count: 'Products Count', actions: 'Actions', noCols: 'No collections found.', edit: 'Edit', delete: 'Delete' },
    'ru': { title: 'Популярные коллекции', newCol: 'Добавить коллекцию', colTitle: 'Заголовок', slug: 'Handle (Slug)', count: 'Количество продуктов', actions: 'Действия', noCols: 'Коллекции не найдены.', edit: 'Редактировать', delete: 'Удалить' },
    'arm': { title: 'Առաջարկվող հավաքածուներ', newCol: 'Ավելացնել հավաքածու', colTitle: 'Վերնագիր', slug: 'Handle (Slug)', count: 'Ապրանքների քանակ', actions: 'Գործողություններ', noCols: 'Հավաքածուներ չեն գտնվել:', edit: 'Խմբագրել', delete: 'Ջնջել' }
  };
  return t[lang] || t['en'];
};

export default function AdminCollectionsList() {
  const [collections, setCollections] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { lang } = useLanguage();
  const t = getTranslations(lang);
  const { token } = useAuth();
  
  const [editingCollection, setEditingCollection] = useState<any | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const fetchCollections = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/admin/collections`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCollections(data);
        setError(null);
      } else {
        setError('Failed to fetch collections');
      }
    } catch (err) {
      setError('An error occurred while fetching collections.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchCollections();
    }
  }, [token]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this collection?')) return;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/admin/collections/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setCollections(collections.filter(c => c.id !== id));
      } else {
        alert('Failed to delete collection');
      }
    } catch (e) {
      alert('Error deleting collection');
    }
  };

  const handleEdit = (collection: any) => {
    setEditingCollection(collection);
    setIsFormOpen(true);
  };

  if (isLoading) return <div>Loading collections...</div>;
  if (error) return <div className={styles.errorText}>{error}</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <h2>{t.title}</h2>
        <button className={styles.submitBtn} style={{ width: 'auto', padding: '0.5rem 1rem' }} onClick={() => { setEditingCollection(null); setIsFormOpen(!isFormOpen); }}>
          {isFormOpen ? 'Cancel' : <><Plus size={16} /> {t.newCol}</>}
        </button>
      </div>

      <AnimatePresence>
        {isFormOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
            <AdminCollectionForm 
              initialData={editingCollection}
              onSuccess={() => {
                setIsFormOpen(false);
                setEditingCollection(null);
                fetchCollections();
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className={styles.tableContainer} style={{ marginTop: '2rem' }}>
        <table className={styles.dataTable}>
          <thead>
            <tr>
              <th>{t.colTitle}</th>
              <th>{t.slug}</th>
              <th>{t.count}</th>
              <th>{t.actions}</th>
            </tr>
          </thead>
          <tbody>
            {collections.map(col => (
              <tr key={col.id}>
                <td>{col.title[lang] || col.title.en}</td>
                <td>{col.handle}</td>
                <td>{col.products?.length || 0}</td>
                <td style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className={styles.actionBtn} onClick={() => handleEdit(col)}>
                    <Edit2 size={16} /> {t.edit}
                  </button>
                  <button className={styles.actionBtn} style={{ color: '#ff4d4f' }} onClick={() => handleDelete(col.id)}>
                    <Trash2 size={16} /> {t.delete}
                  </button>
                </td>
              </tr>
            ))}
            {collections.length === 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center' }}>{t.noCols}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
