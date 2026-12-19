'use client';

import React, { useState, useEffect } from 'react';
import styles from './admin.module.css';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

export default function AdminCollectionForm({ initialData, onSuccess }: { initialData?: any, onSuccess: () => void }) {
  const { token } = useAuth();
  const { lang } = useLanguage();
  const [activeLang, setActiveLang] = useState<'en' | 'ru' | 'arm'>('en');
  
  const [title, setTitle] = useState({ en: '', ru: '', arm: '' });
  const [handle, setHandle] = useState('');
  
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || { en: '', ru: '', arm: '' });
      setHandle(initialData.handle || '');
      setSelectedProductIds(initialData.products?.map((p: any) => p.id) || []);
    }
  }, [initialData]);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/products`)
      .then(res => res.json())
      .then(data => setAllProducts(data));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = initialData
      ? `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/admin/collections/${initialData.id}`
      : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/admin/collections`;
    
    const method = initialData ? 'PATCH' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        title,
        handle,
        productIds: selectedProductIds
      })
    });

    if (res.ok) {
      onSuccess();
    } else {
      alert('Failed to save collection');
    }
  };

  const toggleProduct = (id: number) => {
    if (selectedProductIds.includes(id)) {
      setSelectedProductIds(prev => prev.filter(pid => pid !== id));
    } else {
      setSelectedProductIds(prev => [...prev, id]);
    }
  };

  const filteredProducts = allProducts.filter(p => {
    const name = p.name[lang] || p.name.en;
    return name.toLowerCase().includes(searchTerm.toLowerCase()) || p.id.toString().includes(searchTerm);
  });

  return (
    <form onSubmit={handleSubmit} className={styles.glassCard} style={{ marginBottom: '2rem' }}>
      <div className={styles.langTabs}>
        <button type="button" className={`${styles.langTab} ${activeLang === 'en' ? styles.active : ''}`} onClick={() => setActiveLang('en')}>English</button>
        <button type="button" className={`${styles.langTab} ${activeLang === 'ru' ? styles.active : ''}`} onClick={() => setActiveLang('ru')}>Русский</button>
        <button type="button" className={`${styles.langTab} ${activeLang === 'arm' ? styles.active : ''}`} onClick={() => setActiveLang('arm')}>Հայերեն</button>
      </div>

      <div className={styles.formGroup}>
        <label>Collection Title ({activeLang.toUpperCase()}) *</label>
        <input 
          type="text" 
          required={activeLang === 'en'} 
          value={title[activeLang]} 
          onChange={(e) => setTitle({...title, [activeLang]: e.target.value})} 
        />
      </div>

      <div className={styles.formGroup}>
        <label>Handle (Slug) *</label>
        <input 
          type="text" 
          required 
          value={handle} 
          onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} 
          placeholder="e.g. summer-sale"
        />
      </div>

      <div className={styles.formGroup}>
        <label>Select Products</label>
        <input 
          type="text" 
          placeholder="Search products by name or SKU..." 
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          style={{ marginBottom: '1rem' }}
        />
        <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid rgba(255,255,255,0.2)', padding: '1rem', borderRadius: '8px' }}>
          {filteredProducts.map(p => (
            <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <input 
                type="checkbox" 
                id={`prod-${p.id}`} 
                checked={selectedProductIds.includes(p.id)}
                onChange={() => toggleProduct(p.id)}
              />
              <label htmlFor={`prod-${p.id}`}>[{p.id}] {p.name[lang] || p.name.en}</label>
            </div>
          ))}
          {filteredProducts.length === 0 && <p>No products found.</p>}
        </div>
      </div>

      <button type="submit" className={styles.submitBtn}>
        {initialData ? 'Update Collection' : 'Create Collection'}
      </button>
    </form>
  );
}
