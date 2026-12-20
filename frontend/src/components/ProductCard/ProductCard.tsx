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

  const pAny = product as any;
  const rawQty = pAny.quantity !== undefined && pAny.quantity !== null ? Number(pAny.quantity) : undefined;
  const isOutOfStock = pAny.isAvailable === false || (rawQty !== undefined && Number.isFinite(rawQty) && rawQty <= 0);

  const basePrice = Number(product.price ?? 0);
  const rawDisc = product.discountPrice;
  const discPrice =
    rawDisc !== null && rawDisc !== undefined && Number(rawDisc) > 0 && Number(rawDisc) < basePrice
      ? Number(rawDisc)
      : null;
  const discountPercent =
    discPrice !== null && basePrice > 0
      ? Math.round(((basePrice - discPrice) / basePrice) * 100)
      : 0;

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'en': { new: 'New', addToCart: 'Add to Cart', outOfStock: 'Out of Stock' },
      'ru': { new: 'Новинка', addToCart: 'В корзину', outOfStock: 'Нет в наличии' },
      'arm': { new: 'Նոր', addToCart: 'Ավելացնել զամբյուղ', outOfStock: 'Առկա չէ' }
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
    if (isOutOfStock) return;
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

      {(product.isNew || discountPercent > 0) && (
        <div className={styles.badgesStack}>
          {discountPercent > 0 && (
            <span className={styles.saleBadge}>-{discountPercent}%</span>
          )}
          {product.isNew && <span className={styles.badge}>{getTranslation('new')}</span>}
        </div>
      )}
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
      <div className={styles.priceRow}>
        <p className={styles.productPrice}>
          {(discPrice !== null ? discPrice : basePrice).toLocaleString()} AMD
        </p>
        {discPrice !== null && (
          <span className={styles.originalPrice}>{basePrice.toLocaleString()}</span>
        )}
      </div>
      <button
        type="button"
        className={`${styles.addBtn} ${isOutOfStock ? styles.addBtnDisabled : ''}`}
        onClick={handleAddToCart}
        disabled={isOutOfStock}
      >
        {isOutOfStock ? getTranslation('outOfStock') : getTranslation('addToCart')}
      </button>
    </motion.div>
  );
};

export default ProductCard;
