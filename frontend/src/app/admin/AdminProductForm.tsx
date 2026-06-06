'use client';

import React, { useState, useRef, useEffect } from 'react';
import styles from './admin.module.css';
import { useAuth } from '@/context/AuthContext';
import categoriesData from '@/constants/categories.json';
import { UploadCloud, Image as ImageIcon, Smile } from 'lucide-react';

interface I18nString {
  en: string;
  ru: string;
  arm: string;
}

const EMOJI_LIST = ['💄', '💅', '🧴', '🌸', '🧼', '🧖‍♀️', '💇‍♀️', '✨', '🌿', '💧', '🎀', '🎁', '🛍️', '🍓', '🥥', '🍊', '🌹', '🍯', '💎', '🎨'];

export default function AdminProductForm({ 
  initialData = null, 
  onSuccess 
}: { 
  initialData?: any, 
  onSuccess?: () => void 
}) {
  const { token } = useAuth();
  const [activeLang, setActiveLang] = useState<'en' | 'ru' | 'arm'>('en');
  
  const [id, setId] = useState(initialData?.id?.toString() || '');
  const [name, setName] = useState<I18nString>(initialData?.name || { en: '', ru: '', arm: '' });
  const [description, setDescription] = useState<I18nString>(initialData?.description || { en: '', ru: '', arm: '' });
  const [price, setPrice] = useState(initialData?.price?.toString() || '');
  const [discountPrice, setDiscountPrice] = useState(initialData?.discountPrice?.toString() || '');
  const [quantity, setQuantity] = useState(initialData?.quantity?.toString() || '0');
  const [isAvailable, setIsAvailable] = useState(initialData?.isAvailable ?? true);
  const [isNew, setIsNew] = useState(initialData?.isNew ?? false);
  const [brand, setBrand] = useState(initialData?.brand || '');
  
  const [category, setCategory] = useState(initialData?.category || '');
  const [subcategory1, setSubcategory1] = useState(initialData?.subcategory1 || '');
  const [subcategory2, setSubcategory2] = useState(initialData?.subcategory2 || '');
  
  const [image, setImage] = useState<string | null>(initialData?.image || null);
  
  const [isDragging, setIsDragging] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  useEffect(() => {
    if (initialData) {
      setId(initialData.id?.toString() || '');
      setName(initialData.name || { en: '', ru: '', arm: '' });
      setDescription(initialData.description || { en: '', ru: '', arm: '' });
      setPrice(initialData.price?.toString() || '');
      setDiscountPrice(initialData.discountPrice?.toString() || '');
      setQuantity(initialData.quantity?.toString() || '0');
      setIsAvailable(initialData.isAvailable ?? true);
      setIsNew(initialData.isNew ?? false);
      setBrand(initialData.brand || '');
      setCategory(initialData.category || '');
      setSubcategory1(initialData.subcategory1 || '');
      setSubcategory2(initialData.subcategory2 || '');
      setImage(initialData.image || null);
    } else {
      handleReset();
    }
  }, [initialData]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleReset = () => {
    setId('');
    setName({ en: '', ru: '', arm: '' });
    setDescription({ en: '', ru: '', arm: '' });
    setPrice('');
    setDiscountPrice('');
    setQuantity('0');
    setIsAvailable(true);
    setIsNew(false);
    setBrand('');
    setCategory('');
    setSubcategory1('');
    setSubcategory2('');
    setImage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.en || !category || !subcategory1 || !price) {
      showToast('Please fill all mandatory fields (Name EN, Category, Subcategory, Price)', 'error');
      return;
    }

    setIsLoading(true);

    try {
      const url = initialData 
        ? `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/admin/products/${initialData.id}`
        : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/admin/products`;
      
      const method = initialData ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          id: id ? parseInt(id, 10) : undefined,
          name,
          description,
          price: parseFloat(price),
          discountPrice: discountPrice ? parseFloat(discountPrice) : null,
          quantity: parseInt(quantity, 10),
          isAvailable,
          isNew,
          brand,
          category,
          subcategory1,
          subcategory2,
          image
        })
      });

      if (res.ok) {
        showToast(`Product ${initialData ? 'updated' : 'added'} successfully!`, 'success');
        if (!initialData) handleReset();
        if (onSuccess) onSuccess();
      } else {
        const err = await res.json();
        showToast(err.message || 'Failed to save product', 'error');
      }
    } catch (error) {
      showToast('An unexpected error occurred.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Drag and Drop Logic
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  
  const handleDragLeave = () => {
    setIsDragging(false);
  };
  
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please upload an image file.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      setImage(e.target?.result as string);
      setShowEmojiPicker(false);
    };
    reader.readAsDataURL(file);
  };

  // Category selection data
  const selectedCatObj = categoriesData.find(c => c.id === category);
  const selectedSub1Obj = selectedCatObj?.subcategories?.find(s => s.id === subcategory1);

  return (
    <>
      <form onSubmit={handleSubmit} className={styles.formGrid}>
        
        {/* Media Upload Area */}
        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <label>Product Image / Icon</label>
          <div 
            className={`${styles.dropZone} ${isDragging ? styles.dragging : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => !showEmojiPicker && fileInputRef.current?.click()}
          >
            {image ? (
              <div className={styles.imagePreviewContainer}>
                {image.startsWith('data:') || image.startsWith('http') ? (
                   <img src={image} alt="Preview" className={styles.imagePreview} />
                ) : (
                   <span className={styles.emojiPreview}>{image}</span>
                )}
                <div className={styles.previewActions}>
                   <button type="button" onClick={(e) => { e.stopPropagation(); setImage(null); }} className={styles.clearBtn}>Clear</button>
                </div>
              </div>
            ) : (
              <div className={styles.dropZoneContent}>
                <UploadCloud size={48} color="#ff7e67" />
                <p>Drag & Drop an image here or click to browse</p>
                <div className={styles.dropZoneDivider}>
                  <span>OR</span>
                </div>
                <button type="button" className={styles.emojiToggleBtn} onClick={(e) => { e.stopPropagation(); setShowEmojiPicker(!showEmojiPicker); }}>
                  <Smile size={18} /> Choose an Emoji
                </button>
              </div>
            )}
            <input 
              type="file" 
              ref={fileInputRef} 
              style={{ display: 'none' }} 
              accept="image/*"
              onChange={handleFileChange}
            />
          </div>
          
          {showEmojiPicker && !image && (
            <div className={styles.emojiPicker}>
              {EMOJI_LIST.map(emoji => (
                <button 
                  key={emoji} 
                  type="button" 
                  className={styles.emojiBtn}
                  onClick={() => { setImage(emoji); setShowEmojiPicker(false); }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <div className={styles.langTabs}>
            <button type="button" className={`${styles.langTab} ${activeLang === 'en' ? styles.active : ''}`} onClick={() => setActiveLang('en')}>English</button>
            <button type="button" className={`${styles.langTab} ${activeLang === 'ru' ? styles.active : ''}`} onClick={() => setActiveLang('ru')}>Русский</button>
            <button type="button" className={`${styles.langTab} ${activeLang === 'arm' ? styles.active : ''}`} onClick={() => setActiveLang('arm')}>Հայերեն</button>
          </div>
        </div>

        <div className={styles.formGroup}>
          <label>Product Name ({activeLang.toUpperCase()}) *</label>
          <input 
            type="text" 
            required={activeLang === 'en'} 
            value={name[activeLang]} 
            onChange={(e) => setName({...name, [activeLang]: e.target.value})} 
            placeholder={`Enter name in ${activeLang}`}
          />
        </div>

        <div className={styles.formGroup}>
          <label>Description ({activeLang.toUpperCase()})</label>
          <textarea 
            value={description[activeLang]} 
            onChange={(e) => setDescription({...description, [activeLang]: e.target.value})} 
            placeholder={`Enter description in ${activeLang}`}
            rows={3}
          />
        </div>
        
        {/* Hierarchy */}
        <div className={styles.formGroup}>
          <label>Category *</label>
          <select required value={category} onChange={(e) => { setCategory(e.target.value); setSubcategory1(''); setSubcategory2(''); }}>
            <option value="">Select Category</option>
            {categoriesData.map(c => (
              <option key={c.id} value={c.id}>{c.name.en}</option>
            ))}
          </select>
        </div>

        <div className={styles.formGroup}>
          <label>Subcategory 1 *</label>
          <select required value={subcategory1} onChange={(e) => { setSubcategory1(e.target.value); setSubcategory2(''); }} disabled={!category}>
            <option value="">Select Subcategory</option>
            {selectedCatObj?.subcategories?.map((s: any) => (
              <option key={s.id} value={s.id}>{s.name.en}</option>
            ))}
          </select>
        </div>

        <div className={styles.formGroup}>
          <label>Subcategory 2 (Optional)</label>
          <select value={subcategory2} onChange={(e) => setSubcategory2(e.target.value)} disabled={!subcategory1 || !selectedSub1Obj?.subcategories}>
            <option value="">None</option>
            {selectedSub1Obj?.subcategories?.map((s: any) => (
              <option key={s.id} value={s.id}>{s.name.en}</option>
            ))}
          </select>
        </div>

        <div className={styles.formGroup}>
          <label>Brand (Optional)</label>
          <input 
            type="text" 
            value={brand} 
            onChange={(e) => setBrand(e.target.value)} 
            placeholder="e.g. L'Oreal"
          />
        </div>

        <div className={styles.formGroup}>
          <label>Price (AMD) *</label>
          <input 
            type="number" 
            step="0.01" 
            required 
            value={price} 
            onChange={(e) => setPrice(e.target.value)} 
          />
        </div>

        <div className={styles.formGroup}>
          <label>Discount Price (Optional)</label>
          <input 
            type="number" 
            step="0.01" 
            value={discountPrice} 
            onChange={(e) => setDiscountPrice(e.target.value)} 
          />
        </div>

        <div className={styles.formGroup}>
          <label>Quantity in Stock</label>
          <input 
            type="number" 
            required 
            value={quantity} 
            onChange={(e) => setQuantity(e.target.value)} 
          />
        </div>

        <div className={styles.formGroup}>
          <label>Custom ID (Optional)</label>
          <input 
            type="number" 
            value={id} 
            onChange={(e) => setId(e.target.value)} 
            placeholder="Auto-generated if left blank"
            disabled={!!initialData} // Cannot change ID on edit
          />
        </div>

        <div className={`${styles.formGroup} ${styles.checkboxGroup}`}>
          <input 
            type="checkbox" 
            id="isAvailable" 
            checked={isAvailable} 
            onChange={(e) => setIsAvailable(e.target.checked)} 
          />
          <label htmlFor="isAvailable">Is Available for Sale</label>
        </div>

        <div className={`${styles.formGroup} ${styles.checkboxGroup}`}>
          <input 
            type="checkbox" 
            id="isNew" 
            checked={isNew} 
            onChange={(e) => setIsNew(e.target.checked)} 
          />
          <label htmlFor="isNew">Mark as "New" product</label>
        </div>

        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
          <button type="submit" className={styles.submitBtn} disabled={isLoading}>
            {isLoading ? 'Saving...' : (initialData ? 'Update Product' : 'Add Product')}
          </button>
        </div>
      </form>

      {toast && (
        <div className={`${styles.toast} ${toast.type === 'success' ? styles.toastSuccess : styles.toastError}`}>
          {toast.message}
        </div>
      )}
    </>
  );
}
