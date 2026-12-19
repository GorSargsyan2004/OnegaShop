'use client';

import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { normalizeLang } from '@/utils/categoryTranslations';
import { useAdminText, extractApiError } from './adminI18n';
import styles from './admin.module.css';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

const LANG_OPTIONS: Array<{ code: 'en' | 'ru' | 'arm'; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский' },
  { code: 'arm', label: 'Հայերեն' },
];

export default function AdminCollectionForm({
  initialData,
  onSuccess,
  onNotify,
}: {
  initialData?: any;
  onSuccess: () => void;
  onNotify?: (message: string, type: 'success' | 'error') => void;
}) {
  const { lang } = useLanguage();
  const safeLang = normalizeLang(lang);
  const t = useAdminText(lang);

  const [activeLang, setActiveLang] = useState<'en' | 'ru' | 'arm'>('en');
  const [title, setTitle] = useState({ en: '', ru: '', arm: '' });
  const [handle, setHandle] = useState('');

  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (initialData) {
      setTitle({
        en: initialData.title?.en || '',
        ru: initialData.title?.ru || '',
        arm: initialData.title?.arm || '',
      });
      setHandle(initialData.handle || '');
      setSelectedProductIds(initialData.products?.map((p: any) => p.id) || []);
    } else {
      setTitle({ en: '', ru: '', arm: '' });
      setHandle('');
      setSelectedProductIds([]);
      setSearchTerm('');
    }
  }, [initialData]);

  useEffect(() => {
    fetch(`${API_URL}/api/admin/products`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setAllProducts(Array.isArray(data) ? data : []))
      .catch(() => setAllProducts([]));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.en.trim() || !handle.trim()) {
      onNotify?.('Please enter an English Collection Title and Handle (Slug).', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const url = initialData
        ? `${API_URL}/api/admin/collections/${initialData.id}`
        : `${API_URL}/api/admin/collections`;
      const method = initialData ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: {
            en: title.en.trim(),
            ru: title.ru.trim(),
            arm: title.arm.trim(),
          },
          handle: handle.trim(),
          productIds: selectedProductIds,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify?.(t('collectionSaved'), 'success');
        onSuccess();
      } else {
        onNotify?.(extractApiError(data, 'Failed to save collection.'), 'error');
      }
    } catch {
      onNotify?.('Network error while saving collection.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleProduct = (id: number) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((pid) => pid !== id) : [...prev, id],
    );
  };

  const filteredProducts = allProducts.filter((p) => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return true;
    const pName = (p.name?.[safeLang] || p.name?.en || '').toLowerCase();
    return pName.includes(term) || String(p.id).includes(term);
  });

  return (
    <form onSubmit={handleSubmit} noValidate className={styles.formGrid}>
      <div className={`${styles.formGroup} ${styles.fullWidth}`}>
        <div className={styles.langTabs}>
          {LANG_OPTIONS.map((opt) => {
            const filled = Boolean(title[opt.code]?.trim());
            return (
              <button
                key={opt.code}
                type="button"
                className={`${styles.langTab} ${activeLang === opt.code ? styles.active : ''}`}
                onClick={() => setActiveLang(opt.code)}
              >
                <span className={`${styles.langDot} ${filled ? styles.langDotFilled : ''}`} />
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.formGroup}>
        <label>
          {t('collectionTitle')} ({activeLang.toUpperCase()}) {activeLang === 'en' ? '*' : ''}
        </label>
        <input
          type="text"
          value={title[activeLang]}
          onChange={(e) => setTitle({ ...title, [activeLang]: e.target.value })}
          placeholder={`${t('collectionTitle')} (${activeLang.toUpperCase()})`}
        />
      </div>

      <div className={styles.formGroup}>
        <label>{t('slug')} *</label>
        <input
          type="text"
          value={handle}
          onChange={(e) =>
            setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))
          }
          placeholder="e.g. summer-glow"
        />
      </div>

      <div className={`${styles.formGroup} ${styles.fullWidth}`}>
        <label>
          {t('selectProducts')} ({selectedProductIds.length} {t('selected')})
        </label>
        <div className={styles.searchWrap} style={{ marginBottom: '0.5rem' }}>
          <Search size={15} />
          <input
            type="text"
            placeholder={t('searchProducts')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className={styles.productPickerBox}>
          {filteredProducts.map((p) => (
            <label key={p.id} className={styles.productPickerRow}>
              <input
                type="checkbox"
                checked={selectedProductIds.includes(p.id)}
                onChange={() => toggleProduct(p.id)}
              />
              <span style={{ fontWeight: 600, color: '#7c645c', fontSize: '0.82rem' }}>
                #{p.id}
              </span>
              <span style={{ fontSize: '0.88rem' }}>
                {p.name?.[safeLang] || p.name?.en}
              </span>
            </label>
          ))}
          {filteredProducts.length === 0 && (
            <p style={{ textAlign: 'center', color: '#7c645c', padding: '1rem', fontSize: '0.86rem' }}>
              {t('noProducts')}
            </p>
          )}
        </div>
      </div>

      <div className={`${styles.formGroup} ${styles.fullWidth}`}>
        <button type="submit" className={styles.submitBtn} disabled={isSaving}>
          {isSaving
            ? t('saving')
            : initialData
              ? t('updateCollection')
              : t('createCollection')}
        </button>
      </div>
    </form>
  );
}
