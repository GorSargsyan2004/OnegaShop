'use client';

import React, { useEffect, useState } from 'react';
import styles from './admin.module.css';
import { useLanguage } from '@/context/LanguageContext';
import { Edit2, Trash2, Plus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import AdminBlogForm from './AdminBlogForm';
import { motion, AnimatePresence } from 'framer-motion';

const getTranslations = (lang: string) => {
  const t: Record<string, any> = {
    'en': { title: 'Blog Management', newPost: 'New Post', mainImg: 'Main Image', blogTitle: 'Title', date: 'Date', actions: 'Actions', noBlogs: 'No blog posts found.', edit: 'Edit', delete: 'Delete' },
    'ru': { title: 'Управление блогом', newPost: 'Новый пост', mainImg: 'Главное Изображение', blogTitle: 'Заголовок', date: 'Дата', actions: 'Действия', noBlogs: 'Посты не найдены.', edit: 'Редактировать', delete: 'Удалить' },
    'arm': { title: 'Բլոգի կառավարում', newPost: 'Նոր հրապարակում', mainImg: 'Գլխավոր նկար', blogTitle: 'Վերնագիր', date: 'Ամսաթիվ', actions: 'Գործողություններ', noBlogs: 'Բլոգի գրառումներ չեն գտնվել:', edit: 'Խմբագրել', delete: 'Ջնջել' }
  };
  return t[lang] || t['en'];
};

export default function AdminBlogList() {
  const [blogs, setBlogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { lang } = useLanguage();
  const t = getTranslations(lang);
  const { token } = useAuth();
  
  const [editingBlog, setEditingBlog] = useState<any | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const fetchBlogs = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/admin/blogs`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setBlogs(data);
        setError(null);
      } else {
        setError('Failed to fetch blogs');
      }
    } catch (err) {
      setError('An error occurred while fetching blogs.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchBlogs();
    }
  }, [token]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this blog post?')) return;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/admin/blogs/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setBlogs(blogs.filter(b => b.id !== id));
      } else {
        alert('Failed to delete blog post');
      }
    } catch (e) {
      alert('Error deleting blog post');
    }
  };

  const handleEdit = (blog: any) => {
    setEditingBlog(blog);
    setIsFormOpen(true);
  };

  if (isLoading) return <div>Loading blogs...</div>;
  if (error) return <div className={styles.errorText}>{error}</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <h2>{t.title}</h2>
        <button className={styles.submitBtn} style={{ width: 'auto', padding: '0.5rem 1rem' }} onClick={() => { setEditingBlog(null); setIsFormOpen(!isFormOpen); }}>
          {isFormOpen ? 'Cancel' : <><Plus size={16} /> {t.newPost}</>}
        </button>
      </div>

      <AnimatePresence>
        {isFormOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
            <AdminBlogForm 
              initialData={editingBlog}
              onSuccess={() => {
                setIsFormOpen(false);
                setEditingBlog(null);
                fetchBlogs();
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className={styles.tableContainer} style={{ marginTop: '2rem' }}>
        <table className={styles.dataTable}>
          <thead>
            <tr>
              <th>{t.mainImg}</th>
              <th>{t.blogTitle}</th>
              <th>{t.date}</th>
              <th>{t.actions}</th>
            </tr>
          </thead>
          <tbody>
            {blogs.map(blog => (
              <tr key={blog.id}>
                <td>
                  {blog.images && blog.images.length > 0 ? (
                     ((blog.images[0].startsWith('http') || blog.images[0].startsWith('data:') || blog.images[0].startsWith('/'))) ? (
                       <img src={blog.images[0].startsWith('/uploads') ? `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}${blog.images[0]}` : blog.images[0]} alt="main" style={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 4 }} />
                     ) : (
                       <span style={{ fontSize: '32px' }}>{blog.images[0]}</span>
                     )
                  ) : (
                    <span style={{ color: '#aaa' }}>No img</span>
                  )}
                </td>
                <td>{blog.title[lang] || blog.title.en}</td>
                <td>{new Date(blog.date).toLocaleDateString()}</td>
                <td style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className={styles.actionBtn} onClick={() => handleEdit(blog)}>
                    <Edit2 size={16} /> {t.edit}
                  </button>
                  <button className={styles.actionBtn} style={{ color: '#ff4d4f' }} onClick={() => handleDelete(blog.id)}>
                    <Trash2 size={16} /> {t.delete}
                  </button>
                </td>
              </tr>
            ))}
            {blogs.length === 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center' }}>{t.noBlogs}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
