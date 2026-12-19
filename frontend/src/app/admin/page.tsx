'use client';

import React, { useState } from 'react';
import styles from './admin.module.css';
import { motion, AnimatePresence } from 'framer-motion';
import AdminProductForm from './AdminProductForm';
import AdminProductList from './AdminProductList';
import AdminOrdersTable from './AdminOrdersTable';
import AdminCollectionsList from './AdminCollectionsList';
import AdminBlogList from './AdminBlogList';
import { useLanguage } from '@/context/LanguageContext';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'products' | 'orders' | 'collections' | 'blog'>('products');
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const { lang } = useLanguage();

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'en': {
        title: 'Admin Dashboard',
        subtitle: 'Manage store products, orders, collections, and blog.',
        tabProducts: 'Product Management',
        tabOrders: 'Order Management',
        tabCollections: 'Featured Collections',
        tabBlog: 'Blog Management',
        addBtn: 'Add New Product',
        editBtn: 'Edit Product',
        cancelEditBtn: 'Cancel Edit',
        existing: 'Existing Products'
      },
      'ru': {
        title: 'Панель администратора',
        subtitle: 'Управление товарами, заказами, коллекциями и блогом.',
        tabProducts: 'Управление товарами',
        tabOrders: 'Управление заказами',
        tabCollections: 'Коллекции',
        tabBlog: 'Управление блогом',
        addBtn: 'Добавить товар',
        editBtn: 'Редактировать товар',
        cancelEditBtn: 'Отменить',
        existing: 'Существующие товары'
      },
      'arm': {
        title: 'Ադմինիստրատորի վահանակ',
        subtitle: 'Կառավարեք խանութի ապրանքները, պատվերները, հավաքածուները և բլոգը:',
        tabProducts: 'Ապրանքների կառավարում',
        tabOrders: 'Պատվերների կառավարում',
        tabCollections: 'Հավաքածուներ',
        tabBlog: 'Բլոգի կառավարում',
        addBtn: 'Ավելացնել նոր ապրանք',
        editBtn: 'Խմբագրել ապրանքը',
        cancelEditBtn: 'Չեղարկել',
        existing: 'Առկա ապրանքներ'
      }
    };
    return translations[lang]?.[key] || translations['en'][key];
  };

  return (
    <>
      <div className={styles.pageOverlay} />
      <div className={styles.adminLayout}>
        <div className={styles.dashboardHeader}>
        <h1>{getTranslation('title')}</h1>
        <p>{getTranslation('subtitle')}</p>
      </div>

      <div className={styles.tabs} style={{ overflowX: 'auto', whiteSpace: 'nowrap' }}>
        <button 
          className={`${styles.tab} ${activeTab === 'products' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('products')}
        >
          {getTranslation('tabProducts')}
        </button>
        <button 
          className={`${styles.tab} ${activeTab === 'orders' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          {getTranslation('tabOrders')}
        </button>
        <button 
          className={`${styles.tab} ${activeTab === 'collections' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('collections')}
        >
          {getTranslation('tabCollections')}
        </button>
        <button 
          className={`${styles.tab} ${activeTab === 'blog' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('blog')}
        >
          {getTranslation('tabBlog')}
        </button>
      </div>

      <div className={styles.glassCard}>
        <AnimatePresence mode="wait">
          {activeTab === 'products' && (
            <motion.div
              key="products"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h2>{editingProduct ? getTranslation('editBtn') : getTranslation('addBtn')}</h2>
                {editingProduct && (
                  <button className={styles.backBtn} onClick={() => setEditingProduct(null)}>{getTranslation('cancelEditBtn')}</button>
                )}
              </div>
              <AdminProductForm 
                initialData={editingProduct} 
                onSuccess={() => {
                  setEditingProduct(null);
                  setRefreshKey(prev => prev + 1);
                }} 
              />
              
              <h2 style={{ marginTop: '3rem', marginBottom: '1rem' }}>{getTranslation('existing')}</h2>
              <AdminProductList 
                refreshKey={refreshKey}
                onEdit={(product) => {
                  setEditingProduct(product);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }} 
              />
            </motion.div>
          )}

          {activeTab === 'orders' && (
            <motion.div
              key="orders"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <h2>Recent Orders</h2>
              <AdminOrdersTable />
            </motion.div>
          )}

          {activeTab === 'collections' && (
            <motion.div
              key="collections"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <AdminCollectionsList />
            </motion.div>
          )}

          {activeTab === 'blog' && (
            <motion.div
              key="blog"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <AdminBlogList />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
    </>
  );
}
