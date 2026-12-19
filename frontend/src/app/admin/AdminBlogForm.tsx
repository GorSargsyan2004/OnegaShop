'use client';

import React, { useState, useEffect, useRef } from 'react';
import { UploadCloud, X, Loader2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { isMediaUrl, resolveMediaUrl } from '@/utils/mediaUrl';
import { useAdminText, extractApiError } from './adminI18n';
import styles from './admin.module.css';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

const LANG_OPTIONS: Array<{ code: 'en' | 'ru' | 'arm'; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский' },
  { code: 'arm', label: 'Հայերեն' },
];

export default function AdminBlogForm({
  initialData,
  onSuccess,
  onNotify,
}: {
  initialData?: any;
  onSuccess: () => void;
  onNotify?: (message: string, type: 'success' | 'error') => void;
}) {
  const { lang } = useLanguage();
  const t = useAdminText(lang);

  const [activeLang, setActiveLang] = useState<'en' | 'ru' | 'arm'>('en');
  const [title, setTitle] = useState({ en: '', ru: '', arm: '' });
  const [subtitle, setSubtitle] = useState({ en: '', ru: '', arm: '' });
  const [content, setContent] = useState({ en: '', ru: '', arm: '' });
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const [images, setImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialData) {
      setTitle({
        en: initialData.title?.en || '',
        ru: initialData.title?.ru || '',
        arm: initialData.title?.arm || '',
      });
      setSubtitle({
        en: initialData.subtitle?.en || '',
        ru: initialData.subtitle?.ru || '',
        arm: initialData.subtitle?.arm || '',
      });
      setContent({
        en: initialData.content?.en || '',
        ru: initialData.content?.ru || '',
        arm: initialData.content?.arm || '',
      });
      setDate(
        initialData.date
          ? new Date(initialData.date).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0],
      );
      setImages(Array.isArray(initialData.images) ? initialData.images : []);
    } else {
      setTitle({ en: '', ru: '', arm: '' });
      setSubtitle({ en: '', ru: '', arm: '' });
      setContent({ en: '', ru: '', arm: '' });
      setDate(new Date().toISOString().split('T')[0]);
      setImages([]);
    }
  }, [initialData]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setIsUploading(true);

    const uploadedUrls: string[] = [];
    for (let i = 0; i < e.target.files.length; i++) {
      const file = e.target.files[i];
      if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
        onNotify?.(`${file.name}: must be an image ≤ 5 MB.`, 'error');
        continue;
      }

      const formData = new FormData();
      formData.append('file', file);

      try {
        const res = await fetch(`${API_URL}/api/admin/upload`, {
          method: 'POST',
          credentials: 'include',
          body: formData,
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.url) {
          uploadedUrls.push(data.url);
        } else {
          onNotify?.(extractApiError(data, `Failed to upload ${file.name}`), 'error');
        }
      } catch {
        onNotify?.(`Network error uploading ${file.name}`, 'error');
      }
    }

    if (uploadedUrls.length > 0) {
      setImages((prev) => [...prev, ...uploadedUrls]);
    }
    setIsUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const setAsMainImage = (index: number) => {
    if (index === 0) return;
    setImages((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.unshift(item);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.en.trim() || !content.en.trim()) {
      onNotify?.('Please enter an English Title and Content for the post.', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const url = initialData
        ? `${API_URL}/api/admin/blogs/${initialData.id}`
        : `${API_URL}/api/admin/blogs`;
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
          subtitle: {
            en: subtitle.en.trim(),
            ru: subtitle.ru.trim(),
            arm: subtitle.arm.trim(),
          },
          content: {
            en: content.en.trim(),
            ru: content.ru.trim(),
            arm: content.arm.trim(),
          },
          date,
          images,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onNotify?.(t('blogSaved'), 'success');
        onSuccess();
      } else {
        onNotify?.(extractApiError(data, 'Failed to save blog post.'), 'error');
      }
    } catch {
      onNotify?.('Network error while saving blog post.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className={styles.formGrid}>
      <div className={`${styles.formGroup} ${styles.fullWidth}`}>
        <div className={styles.langTabs}>
          {LANG_OPTIONS.map((opt) => {
            const filled = Boolean(title[opt.code]?.trim() && content[opt.code]?.trim());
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
          {t('blogTitle')} ({activeLang.toUpperCase()}) {activeLang === 'en' ? '*' : ''}
        </label>
        <input
          type="text"
          value={title[activeLang]}
          onChange={(e) => setTitle({ ...title, [activeLang]: e.target.value })}
        />
      </div>

      <div className={styles.formGroup}>
        <label>
          {t('blogSubtitle')} ({activeLang.toUpperCase()})
        </label>
        <input
          type="text"
          value={subtitle[activeLang]}
          onChange={(e) => setSubtitle({ ...subtitle, [activeLang]: e.target.value })}
        />
      </div>

      <div className={`${styles.formGroup} ${styles.fullWidth}`}>
        <label>
          {t('blogContent')} ({activeLang.toUpperCase()}) {activeLang === 'en' ? '*' : ''}
        </label>
        <textarea
          rows={8}
          value={content[activeLang]}
          onChange={(e) => setContent({ ...content, [activeLang]: e.target.value })}
          style={{ whiteSpace: 'pre-wrap' }}
        />
      </div>

      <div className={styles.formGroup}>
        <label>{t('date')}</label>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      <div className={`${styles.formGroup} ${styles.fullWidth}`}>
        <label>{t('blogImages')}</label>
        <div className={styles.blogImageGrid}>
          {images.map((img, i) => (
            <div
              key={`${img}-${i}`}
              className={`${styles.blogImageTile} ${
                i === 0 ? styles.blogImageTileCover : ''
              }`}
            >
              {isMediaUrl(img) ? (
                <img
                  src={resolveMediaUrl(img)}
                  alt={`blog-img-${i}`}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '2.5rem',
                  }}
                >
                  {img}
                </div>
              )}

              {i === 0 && (
                <span
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    width: '100%',
                    background: 'rgba(var(--salmon-rgb), 0.9)',
                    color: '#fff',
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textAlign: 'center',
                    padding: '3px 0',
                  }}
                >
                  {t('coverTag')}
                </span>
              )}

              <button
                type="button"
                onClick={() => removeImage(i)}
                style={{
                  position: 'absolute',
                  top: 6,
                  right: 6,
                  width: 24,
                  height: 24,
                  background: 'rgba(34, 24, 21, 0.68)',
                  border: 'none',
                  borderRadius: '50%',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                aria-label="Remove image"
              >
                <X size={13} />
              </button>

              {i !== 0 && (
                <button
                  type="button"
                  onClick={() => setAsMainImage(i)}
                  style={{
                    position: 'absolute',
                    bottom: 6,
                    left: 6,
                    background: 'rgba(34, 24, 21, 0.72)',
                    border: 'none',
                    borderRadius: 999,
                    color: '#fff',
                    cursor: 'pointer',
                    padding: '3px 8px',
                    fontSize: '0.68rem',
                    fontWeight: 600,
                  }}
                >
                  {t('setMain')}
                </button>
              )}
            </div>
          ))}

          <button
            type="button"
            className={styles.blogUploadTile}
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            {isUploading ? (
              <Loader2 size={22} className="animate-spin" />
            ) : (
              <>
                <UploadCloud size={22} />
                <span>{t('upload')}</span>
              </>
            )}
          </button>

          <input
            type="file"
            ref={fileInputRef}
            style={{ display: 'none' }}
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            onChange={handleFileUpload}
          />
        </div>
      </div>

      <div className={`${styles.formGroup} ${styles.fullWidth}`}>
        <button
          type="submit"
          className={styles.submitBtn}
          disabled={isUploading || isSaving}
        >
          {isSaving ? t('saving') : initialData ? t('updatePost') : t('publishPost')}
        </button>
      </div>
    </form>
  );
}
