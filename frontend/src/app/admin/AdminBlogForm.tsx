'use client';

import React, { useState, useEffect, useRef } from 'react';
import styles from './admin.module.css';
import { useAuth } from '@/context/AuthContext';
import { UploadCloud, X } from 'lucide-react';

export default function AdminBlogForm({ initialData, onSuccess }: { initialData?: any, onSuccess: () => void }) {
  const { token } = useAuth();
  const [activeLang, setActiveLang] = useState<'en' | 'ru' | 'arm'>('en');
  
  const [title, setTitle] = useState({ en: '', ru: '', arm: '' });
  const [subtitle, setSubtitle] = useState({ en: '', ru: '', arm: '' });
  const [content, setContent] = useState({ en: '', ru: '', arm: '' });
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  
  const [images, setImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || { en: '', ru: '', arm: '' });
      setSubtitle(initialData.subtitle || { en: '', ru: '', arm: '' });
      setContent(initialData.content || { en: '', ru: '', arm: '' });
      if (initialData.date) {
         setDate(new Date(initialData.date).toISOString().split('T')[0]);
      }
      setImages(initialData.images || []);
    }
  }, [initialData]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setIsUploading(true);

    const uploadedUrls: string[] = [];
    for (let i = 0; i < e.target.files.length; i++) {
      const file = e.target.files[i];
      const formData = new FormData();
      formData.append('file', file);

      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/admin/upload`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        });
        if (res.ok) {
          const data = await res.json();
          uploadedUrls.push(data.url);
        }
      } catch (err) {
        console.error('Failed to upload file', err);
      }
    }
    
    setImages(prev => [...prev, ...uploadedUrls]);
    setIsUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const setAsMainImage = (index: number) => {
    if (index === 0) return;
    setImages(prev => {
      const newImages = [...prev];
      const item = newImages.splice(index, 1)[0];
      newImages.unshift(item);
      return newImages;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = initialData
      ? `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/admin/blogs/${initialData.id}`
      : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/admin/blogs`;
    
    const method = initialData ? 'PATCH' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        title,
        subtitle,
        content,
        date,
        images
      })
    });

    if (res.ok) {
      onSuccess();
    } else {
      alert('Failed to save blog post');
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.glassCard} style={{ marginBottom: '2rem' }}>
      <div className={styles.langTabs}>
        <button type="button" className={`${styles.langTab} ${activeLang === 'en' ? styles.active : ''}`} onClick={() => setActiveLang('en')}>English</button>
        <button type="button" className={`${styles.langTab} ${activeLang === 'ru' ? styles.active : ''}`} onClick={() => setActiveLang('ru')}>Русский</button>
        <button type="button" className={`${styles.langTab} ${activeLang === 'arm' ? styles.active : ''}`} onClick={() => setActiveLang('arm')}>Հայերեն</button>
      </div>

      <div className={styles.formGroup}>
        <label>Title ({activeLang.toUpperCase()}) *</label>
        <input 
          type="text" 
          required={activeLang === 'en'} 
          value={title[activeLang]} 
          onChange={(e) => setTitle({...title, [activeLang]: e.target.value})} 
        />
      </div>

      <div className={styles.formGroup}>
        <label>Subtitle ({activeLang.toUpperCase()})</label>
        <input 
          type="text" 
          value={subtitle[activeLang]} 
          onChange={(e) => setSubtitle({...subtitle, [activeLang]: e.target.value})} 
        />
      </div>

      <div className={styles.formGroup}>
        <label>Content ({activeLang.toUpperCase()}) *</label>
        <textarea 
          required={activeLang === 'en'}
          rows={10}
          value={content[activeLang]} 
          onChange={(e) => setContent({...content, [activeLang]: e.target.value})} 
          style={{ whiteSpace: 'pre-wrap' }}
        />
      </div>

      <div className={styles.formGroup}>
        <label>Date</label>
        <input 
          type="date" 
          required 
          value={date} 
          onChange={(e) => setDate(e.target.value)} 
        />
      </div>

      <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
        <label>Blog Images (Local Upload)</label>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          {images.map((img, i) => (
            <div key={i} style={{ position: 'relative', width: '120px', height: '120px', borderRadius: '8px', overflow: 'hidden', border: i === 0 ? '2px solid #ff7e67' : '1px solid rgba(255,255,255,0.2)' }}>
              {((img.startsWith('http') || img.startsWith('data:') || img.startsWith('/'))) ? (
                <img src={img.startsWith('/uploads') ? `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}${img}` : img} alt={`blog-img-${i}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: '48px' }}>{img}</span>
                </div>
              )}
              {i === 0 && <span style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', background: 'rgba(255,126,103,0.8)', color: '#fff', fontSize: '10px', textAlign: 'center', padding: '2px' }}>MAIN IMAGE</span>}
              <button type="button" onClick={() => removeImage(i)} style={{ position: 'absolute', top: 5, right: 5, background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: '50%', color: 'white', cursor: 'pointer', padding: '2px' }}>
                <X size={14} />
              </button>
              {i !== 0 && (
                <button type="button" onClick={() => setAsMainImage(i)} style={{ position: 'absolute', top: 5, left: 5, background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: '4px', color: 'white', cursor: 'pointer', padding: '2px 4px', fontSize: '10px' }}>
                  Set Main
                </button>
              )}
            </div>
          ))}
          <div 
            style={{ width: '120px', height: '120px', borderRadius: '8px', border: '1px dashed rgba(255,255,255,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexDirection: 'column', gap: '0.5rem', background: 'rgba(255,255,255,0.05)' }}
            onClick={() => fileInputRef.current?.click()}
          >
            {isUploading ? <span>Uploading...</span> : <><UploadCloud size={24} /><span>Upload</span></>}
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            style={{ display: 'none' }} 
            accept="image/*"
            multiple
            onChange={handleFileUpload}
          />
        </div>
      </div>

      <button type="submit" className={styles.submitBtn} disabled={isUploading}>
        {initialData ? 'Update Post' : 'Publish Post'}
      </button>
    </form>
  );
}
