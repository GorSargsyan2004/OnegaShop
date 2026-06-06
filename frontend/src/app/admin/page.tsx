'use client';

import React, { useState } from 'react';
import styles from './admin.module.css';
import { motion, AnimatePresence } from 'framer-motion';
import AdminProductForm from './AdminProductForm';
import AdminProductList from './AdminProductList';
import AdminOrdersTable from './AdminOrdersTable';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'products' | 'orders'>('products');
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <>
      <div className={styles.pageOverlay} />
      <div className={styles.adminLayout}>
        <div className={styles.dashboardHeader}>
        <h1>Admin Dashboard</h1>
        <p>Manage store products and monitor customer orders.</p>
      </div>

      <div className={styles.tabs}>
        <button 
          className={`${styles.tab} ${activeTab === 'products' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('products')}
        >
          Product Management
        </button>
        <button 
          className={`${styles.tab} ${activeTab === 'orders' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          Order Management
        </button>
      </div>

      <div className={styles.glassCard}>
        <AnimatePresence mode="wait">
          {activeTab === 'products' ? (
            <motion.div
              key="products"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h2>{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
                {editingProduct && (
                  <button className={styles.backBtn} onClick={() => setEditingProduct(null)}>Cancel Edit</button>
                )}
              </div>
              <AdminProductForm 
                initialData={editingProduct} 
                onSuccess={() => {
                  setEditingProduct(null);
                  setRefreshKey(prev => prev + 1);
                }} 
              />
              
              <h2 style={{ marginTop: '3rem', marginBottom: '1rem' }}>Existing Products</h2>
              <AdminProductList 
                key={refreshKey}
                onEdit={(product) => {
                  setEditingProduct(product);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }} 
              />
            </motion.div>
          ) : (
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
        </AnimatePresence>
      </div>
    </div>
    </>
  );
}
