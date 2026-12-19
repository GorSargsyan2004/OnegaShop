'use client';

import React, { useState, useEffect } from 'react';
import styles from './ProductDetailsModal.module.css';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { Product } from '@/data/mockProducts';
import { translateCategory } from '@/utils/categoryTranslations';
import { isMediaUrl, resolveMediaUrl } from '@/utils/mediaUrl';
import {
  Heart,
  X,
  ShoppingBag,
  Minus,
  Plus,
  Sparkles,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ProductDetailsModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

const ProductDetailsModal: React.FC<ProductDetailsModalProps> = ({
  product,
  isOpen,
  onClose,
}) => {
  const { isAuthenticated, openLoginModal, favorites, toggleFavorite, getLikesCount } =
    useAuth();
  const { lang } = useLanguage();
  const { addToCart } = useCart();
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setActiveImageIndex(0);
    setQuantity(1);
  }, [product, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      en: {
        addToCart: 'Add to Cart',
        outOfStock: 'Out of Stock',
        inStock: 'In Stock',
        lowStock: 'Low Stock',
        newBadge: 'New',
        save: 'Save',
        authentic: '100% Authentic',
        delivery: 'Phone-Confirmed Delivery',
        noDescription: 'Carefully curated cosmetics for effortless everyday radiance.',
      },
      ru: {
        addToCart: 'В корзину',
        outOfStock: 'Нет в наличии',
        inStock: 'В наличии',
        lowStock: 'Осталось мало',
        newBadge: 'Новинка',
        save: 'Скидка',
        authentic: '100% Оригинал',
        delivery: 'Доставка с подтверждением',
        noDescription: 'Тщательно подобранная косметика для ежедневного ухода и сияния.',
      },
      arm: {
        addToCart: 'Ավելացնել զամբյուղ',
        outOfStock: 'Առկա չէ',
        inStock: 'Առկա է',
        lowStock: 'Սահմանափակ քանակ',
        newBadge: 'Նոր',
        save: 'Զեղչ',
        authentic: '100% Օրիգինալ',
        delivery: 'Հաստատված առաքում',
        noDescription: 'Խնամքով ընտրված կոսմետիկա ամենօրյա խնամքի և փայլի համար։',
      },
    };
    return translations[lang]?.[key] || translations.en[key];
  };

  const rawProduct = product as (Product & {
    image?: string;
    brand?: string;
    quantity?: number;
    isAvailable?: boolean;
    subcategory1?: string;
  }) | null;

  const isFavorite = product ? favorites.includes(product.id) : false;
  const displayedLikes = product ? getLikesCount(product.id, product.likesCount) : 0;

  const basePrice = Number(product?.price ?? 0);
  const safeBasePrice = Number.isFinite(basePrice) && basePrice >= 0 ? basePrice : 0;
  const discountPriceNum =
    rawProduct?.discountPrice !== undefined &&
    rawProduct?.discountPrice !== null &&
    String(rawProduct?.discountPrice) !== ''
      ? Number(rawProduct.discountPrice)
      : NaN;
  const hasDiscount =
    Number.isFinite(discountPriceNum) && discountPriceNum > 0 && discountPriceNum < safeBasePrice;
  const activePrice = hasDiscount ? discountPriceNum : safeBasePrice;
  const discountPercent = hasDiscount
    ? Math.max(1, Math.round(((safeBasePrice - activePrice) / safeBasePrice) * 100))
    : 0;

  const stockQty = typeof rawProduct?.quantity === 'number' ? rawProduct.quantity : undefined;
  const isAvailable =
    rawProduct?.isAvailable === false || (stockQty !== undefined && stockQty <= 0) ? false : true;
  const isLowStock = isAvailable && stockQty !== undefined && stockQty <= 5;

  const gallery: string[] = [];
  if (rawProduct?.image) {
    gallery.push(rawProduct.image);
  }
  if (product?.images && Array.isArray(product.images)) {
    for (const img of product.images) {
      if (img && !gallery.includes(img)) gallery.push(img);
    }
  }
  const currentMedia = gallery[activeImageIndex] || '✨';

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!product) return;
    if (!isAuthenticated) {
      openLoginModal();
    } else {
      toggleFavorite(product.id, product.likesCount);
    }
  };

  const handleAddToCart = () => {
    if (!product || !isAvailable) return;
    addToCart(product, quantity);
    onClose();
  };

  const maxQty = stockQty !== undefined && stockQty > 0 ? stockQty : 99;

  return (
    <AnimatePresence>
      {isOpen && product && (
        <motion.div
          key="product-details-overlay"
          className={styles.overlay}
          style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={{ duration: 0.22 }}
        >
          <motion.div
            className={styles.modal}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.94, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 18 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label={product.name[lang as keyof typeof product.name] || product.name.en}
          >
            <button
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              aria-label="Close"
            >
              <X size={18} />
            </button>

            {/* Left Showcase Stage */}
            <div className={styles.imageSection}>
              <div className={styles.stageBadges}>
                {product.isNew && (
                  <span className={styles.newBadge}>
                    <Sparkles size={12} />
                    {getTranslation('newBadge')}
                  </span>
                )}
                {hasDiscount && (
                  <span className={styles.discountBadge}>-{discountPercent}%</span>
                )}
              </div>

              <div className={styles.mainImage}>
                <motion.div
                  key={activeImageIndex}
                  className={styles.mediaFrame}
                  initial={{ opacity: 0.3, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.2 }}
                >
                    {isMediaUrl(currentMedia) ? (
                      <img
                        src={resolveMediaUrl(currentMedia)}
                        alt={product.name[lang as keyof typeof product.name] || product.name.en}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className={styles.productPhoto}
                      />
                    ) : (
                      <span className={styles.emojiMedia}>{currentMedia}</span>
                    )}
                </motion.div>
              </div>

              {gallery.length > 1 && (
                <div className={styles.carousel}>
                  {gallery.map((img, index) => (
                    <button
                      type="button"
                      key={index}
                      className={`${styles.thumbnail} ${index === activeImageIndex ? styles.active : ''}`}
                      onClick={() => setActiveImageIndex(index)}
                      aria-label={`View image ${index + 1}`}
                    >
                      {isMediaUrl(img) ? (
                        <img src={resolveMediaUrl(img)} alt="" className={styles.thumbPhoto} />
                      ) : (
                        <span>{img}</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Info Panel */}
            <div className={styles.infoSection}>
              <div className={styles.metaRow}>
                <span className={styles.categoryPill}>
                  {translateCategory(product.category, lang)}
                  {rawProduct?.subcategory1
                    ? ` · ${translateCategory(rawProduct.subcategory1, lang)}`
                    : ''}
                </span>
                {rawProduct?.brand && (
                  <span className={styles.brandTag}>{rawProduct.brand}</span>
                )}
              </div>

              <h2 className={styles.title}>
                {product.name[lang as keyof typeof product.name] || product.name.en}
              </h2>

              <div className={styles.priceStockRow}>
                <div className={styles.priceBlock}>
                  <span className={styles.price}>{activePrice.toLocaleString()} AMD</span>
                  {hasDiscount && (
                    <span className={styles.originalPrice}>
                      {safeBasePrice.toLocaleString()} AMD
                    </span>
                  )}
                </div>

                <span
                  className={`${styles.stockPill} ${
                    !isAvailable
                      ? styles.stockOut
                      : isLowStock
                        ? styles.stockLow
                        : styles.stockIn
                  }`}
                >
                  <span className={styles.stockDot} />
                  {!isAvailable
                    ? getTranslation('outOfStock')
                    : isLowStock
                      ? getTranslation('lowStock')
                      : getTranslation('inStock')}
                </span>
              </div>

              <div className={styles.divider} />

              <div className={styles.descriptionWrap}>
                <p className={styles.description}>
                  {product.description?.[lang as keyof typeof product.description] ||
                    product.description?.en ||
                    getTranslation('noDescription')}
                </p>
              </div>

              <div className={styles.actions}>
                {isAvailable && (
                  <div className={styles.qtyStepper} aria-label="Quantity">
                    <button
                      type="button"
                      className={styles.qtyBtn}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span className={styles.qtyValue}>{quantity}</span>
                    <button
                      type="button"
                      className={styles.qtyBtn}
                      onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                      disabled={quantity >= maxQty}
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                )}

                <motion.button
                  type="button"
                  className={styles.addBtn}
                  onClick={handleAddToCart}
                  disabled={!isAvailable}
                  whileTap={isAvailable ? { scale: 0.98 } : undefined}
                >
                  <ShoppingBag size={18} />
                  <span>
                    {isAvailable ? getTranslation('addToCart') : getTranslation('outOfStock')}
                  </span>
                </motion.button>

                <motion.button
                  type="button"
                  className={`${styles.likeBtn} ${isFavorite ? styles.likeBtnActive : ''}`}
                  onClick={handleLikeClick}
                  whileTap={{ scale: 0.92 }}
                  aria-label="Toggle favorite"
                >
                  <motion.div
                    className={styles.heartIconWrap}
                    animate={{
                      scale: isFavorite ? [1, 1.28, 1.08] : 1,
                    }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                  >
                    <Heart
                      size={20}
                      fill={isFavorite ? 'var(--salmon)' : 'none'}
                      color={isFavorite ? 'var(--salmon)' : '#7a635c'}
                    />
                  </motion.div>
                  <span className={styles.likesCount}>{displayedLikes}</span>
                </motion.button>
              </div>

              <div className={styles.trustStrip}>
                <span className={styles.trustItem}>
                  <ShieldCheck size={14} />
                  {getTranslation('authentic')}
                </span>
                <span className={styles.trustDot} />
                <span className={styles.trustItem}>
                  <Truck size={14} />
                  {getTranslation('delivery')}
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ProductDetailsModal;
