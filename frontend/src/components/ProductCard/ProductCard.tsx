'use client';

import React, { useState, useEffect } from 'react';
import styles from './ProductCard.module.css';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { Heart } from 'lucide-react';
import { motion } from 'framer-motion';
import { Product } from '@/data/mockProducts';
import { useCart } from '@/context/CartContext';
import { translateCategory } from '@/utils/categoryTranslations';
import { isMediaUrl, resolveMediaUrl } from '@/utils/mediaUrl';

interface ProductCardProps {
  product: Product;
  onClick: (product: Product) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onClick }) => {
  const { isAuthenticated, openLoginModal, favorites, toggleFavorite, getLikesCount } = useAuth();
  const { lang } = useLanguage();
  const { addToCart } = useCart();
  const [imgFailed, setImgFailed] = useState(false);
  const rawImg = (product as any).image;
  useEffect(() => {
    setImgFailed(false);
  }, [rawImg]);
  const isFavorite = favorites.includes(product.id);
  const displayedLikes = getLikesCount(product.id, product.likesCount);

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'en': { new: 'New', addToCart: 'Add to Cart' },
      'ru': { new: 'Новинка', addToCart: 'В корзину' },
      'arm': { new: 'Նոր', addToCart: 'Ավելացնել զամբյուղ' }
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

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product);
  };

  return (
    <motion.div
      className={styles.card}
      onClick={() => onClick(product)}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      <motion.button
        className={styles.likeBtn}
        onClick={handleLikeClick}
        whileTap={{ scale: 0.9 }}
      >
        <motion.div
          animate={{
            scale: isFavorite ? 1.2 : 1,
            color: isFavorite ? 'var(--salmon)' : '#999',
          }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
        >
          <Heart size={16} fill={isFavorite ? 'var(--salmon)' : 'none'} />
        </motion.div>
        <span className={styles.likesCount}>{displayedLikes}</span>
      </motion.button>

      {product.isNew && <span className={styles.badge}>{getTranslation('new')}</span>}
      <div className={styles.imagePlaceholder}>
        {isMediaUrl(rawImg) && !imgFailed ? (
          <img
            src={resolveMediaUrl(rawImg)}
            alt={product.name?.en || 'Product'}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={styles.productImg}
          />
        ) : (
          <span className={styles.productEmoji}>
            {rawImg && !isMediaUrl(rawImg) ? rawImg : (product.images?.[0] || '✨')}
          </span>
        )}
      </div>
      <div className={styles.infoBlock}>
        <p className={styles.categoryLabel}>
          {translateCategory(product.category, lang)}
        </p>
        <h3 className={styles.productName}>{product.name[lang as keyof typeof product.name] || product.name.en}</h3>
      </div>
      <p className={styles.productPrice}>{product.price.toLocaleString()} AMD</p>
      <button className={styles.addBtn} onClick={handleAddToCart}>{getTranslation('addToCart')}</button>
    </motion.div>
  );
};

export default ProductCard;
