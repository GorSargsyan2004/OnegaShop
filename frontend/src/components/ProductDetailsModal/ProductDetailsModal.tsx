'use client';

import React, { useState, useEffect } from 'react';
import styles from './ProductDetailsModal.module.css';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { Product } from '@/data/mockProducts';
import { translateCategory } from '@/utils/categoryTranslations';
import { Heart, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ProductDetailsModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

const ProductDetailsModal: React.FC<ProductDetailsModalProps> = ({ product, isOpen, onClose }) => {
  const { isAuthenticated, openLoginModal, favorites, toggleFavorite, getLikesCount } = useAuth();
  const { lang } = useLanguage();
  const { addToCart } = useCart();
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Reset image index when product changes
  useEffect(() => {
    setActiveImageIndex(0);
  }, [product]);

  if (!isOpen || !product) return null;

  const isFavorite = favorites.includes(product.id);
  const displayedLikes = getLikesCount(product.id, product.likesCount);

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'en': { addToCart: 'Add to Cart', likes: 'Likes' },
      'ru': { addToCart: 'В корзину', likes: 'Нравится' },
      'arm': { addToCart: 'Ավելացնել զամբյուղ', likes: 'Հավանել են' }
    };
    return translations[lang]?.[key] || translations['en'][key];
  };

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      openLoginModal();
    } else {
      toggleFavorite(product.id, product.likesCount);
    }
  };

  return (
    <AnimatePresence>
      <div className={styles.overlay} onClick={onClose}>
        <motion.div
          className={styles.modal}
          onClick={(e) => e.stopPropagation()}
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.3 }}
        >
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={20} />
          </button>

          <div className={styles.imageSection}>
            <div className={styles.mainImage}>
              {((product as any).image && typeof (product as any).image === 'string' && ((product as any).image.startsWith('http') || (product as any).image.startsWith('/') || (product as any).image.startsWith('data:'))) ? (
                <img src={(product as any).image} alt={product.name?.en || 'Product'} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }} />
              ) : (
                <span style={{ fontSize: '6rem', position: 'relative', zIndex: 10 }}>
                  {((product as any).image) ? (product as any).image : (product.images?.[activeImageIndex] || '🖼️')}
                </span>
              )}
            </div>

            {product.images && Array.isArray(product.images) && product.images.length > 1 && (
              <div className={styles.carousel}>
                {product.images.map((img, index) => (
                  <div
                    key={index}
                    className={`${styles.thumbnail} ${index === activeImageIndex ? styles.active : ''}`}
                    onClick={() => setActiveImageIndex(index)}
                  >
                    {img}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={styles.infoSection}>
            <span className={styles.category}>{translateCategory(product.category, lang)}</span>
            <h2 className={styles.title}>
              {product.name[lang as keyof typeof product.name] || product.name.en}
            </h2>
            <div className={styles.price}>{product.price.toLocaleString()} AMD</div>

            <p className={styles.description}>
              {product.description?.[lang as keyof typeof product.description] || product.description?.en || ''}
            </p>

            <div className={styles.actions}>
              <button
                className={styles.addBtn}
                onClick={() => {
                  addToCart(product);
                  onClose();
                }}
              >
                {getTranslation('addToCart')}
              </button>

              <button className={styles.likeBtn} onClick={handleLikeClick}>
                <motion.div
                  animate={{
                    scale: isFavorite ? 1.2 : 1,
                    color: isFavorite ? '#FA8072' : '#999',
                  }}
                  transition={{ duration: 0.3, ease: 'easeInOut' }}
                >
                  <Heart size={24} fill={isFavorite ? '#FA8072' : 'none'} />
                </motion.div>
                <span className={styles.likesCount}>{displayedLikes}</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ProductDetailsModal;
