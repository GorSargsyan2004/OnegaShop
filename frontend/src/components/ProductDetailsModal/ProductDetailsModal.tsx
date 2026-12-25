'use client';

import React, { useState, useEffect, useRef } from 'react';
import styles from './ProductDetailsModal.module.css';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { Product } from '@/data/mockProducts';
import { translateCategory } from '@/utils/categoryTranslations';
import { isMediaUrl, resolveMediaUrl } from '@/utils/mediaUrl';
import { trackStoreEvent } from '@/utils/analytics';
import {
  Heart,
  X,
  ShoppingBag,
  Minus,
  Plus,
  Sparkles,
  ShieldCheck,
  Truck,
  Droplets,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ProductDetailsModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

interface ParsedScentNotes {
  family: string | null;
  top: string;
  heart: string;
  base: string;
}

function parseFragranceNotes(text: string): ParsedScentNotes | null {
  if (!text || !text.includes('·')) return null;
  const parts = text
    .split('·')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length !== 3) return null;

  let family: string | null = null;
  let top = parts[0];

  // Match family prefix separated by ASCII period "." or Armenian full stop "․" (U+0589) or ":"
  const sepMatch = top.match(/^([^.․:]{3,60})[.․:]\s+(.+)$/);
  if (sepMatch) {
    family = sepMatch[1].trim();
    top = sepMatch[2].trim();
  }

  return {
    family,
    top,
    heart: parts[1],
    base: parts[2],
  };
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
  const [imgFailed, setImgFailed] = useState(false);
  const [limitHint, setLimitHint] = useState(false);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setActiveImageIndex(0);
    setQuantity(1);
    setImgFailed(false);
    setLimitHint(false);
    if (isOpen && product?.id) {
      trackStoreEvent({ type: 'product_view', productId: product.id });
    }
  }, [product, isOpen]);

  useEffect(() => {
    setImgFailed(false);
  }, [activeImageIndex]);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    };
  }, []);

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
        onlyLeftPrefix: 'Only',
        onlyLeftSuffix: 'left',
        maxStockHint: 'Maximum available in stock:',
        newBadge: 'New',
        authentic: '100% Authentic',
        delivery: 'Phone-Confirmed Delivery',
        noDescription: 'Carefully curated cosmetics for effortless everyday radiance.',
        scentProfile: 'Fragrance Notes',
        topNotes: 'Top',
        heartNotes: 'Heart',
        baseNotes: 'Base',
      },
      ru: {
        addToCart: 'В корзину',
        outOfStock: 'Нет в наличии',
        inStock: 'В наличии',
        onlyLeftPrefix: 'Осталось',
        onlyLeftSuffix: 'шт.',
        maxStockHint: 'Максимум в наличии:',
        newBadge: 'Новинка',
        authentic: '100% Оригинал',
        delivery: 'Доставка с подтверждением',
        noDescription: 'Тщательно подобранная косметика для ежедневного ухода и сияния.',
        scentProfile: 'Пирамида аромата',
        topNotes: 'Верхние',
        heartNotes: 'Сердце',
        baseNotes: 'База',
      },
      arm: {
        addToCart: 'Ավելացնել զամբյուղ',
        outOfStock: 'Առկա չէ',
        inStock: 'Առկա է',
        onlyLeftPrefix: 'Մնացել է',
        onlyLeftSuffix: 'հատ',
        maxStockHint: 'Առավելագույն առկա քանակը՝',
        newBadge: 'Նոր',
        authentic: '100% Օրիգինալ',
        delivery: 'Հաստատված առաքում',
        noDescription: 'Խնամքով ընտրված կոսմետիկա ամենօրյա խնամքի և փայլի համար։',
        scentProfile: 'Բույրի նոտաներ',
        topNotes: 'Վերին',
        heartNotes: 'Սրտի',
        baseNotes: 'Հիմնական',
      },
    };
    return translations[lang]?.[key] || translations.en[key];
  };

  const rawProduct = product as (Product & {
    image?: string;
    brand?: string;
    quantity?: number | string;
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

  const parsedStock =
    rawProduct?.quantity !== undefined && rawProduct?.quantity !== null
      ? Number(rawProduct.quantity)
      : undefined;
  const stockQty =
    parsedStock !== undefined && Number.isFinite(parsedStock) ? parsedStock : undefined;

  const isAvailable =
    rawProduct?.isAvailable === false || (stockQty !== undefined && stockQty <= 0) ? false : true;
  const isLowStock = isAvailable && stockQty !== undefined && stockQty <= 5;
  const maxQty = stockQty !== undefined && stockQty > 0 ? Math.floor(stockQty) : 99;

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

  const descriptionText =
    product?.description?.[lang as keyof typeof product.description] ||
    product?.description?.en ||
    getTranslation('noDescription');
  const parsedScent = parseFragranceNotes(descriptionText);

  const triggerLimitHint = () => {
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    setLimitHint(true);
    hintTimerRef.current = setTimeout(() => setLimitHint(false), 2600);
  };

  const handleDecreaseQty = () => {
    if (quantity > 1) {
      setQuantity((q) => Math.max(1, q - 1));
      setLimitHint(false);
    }
  };

  const handleIncreaseQty = () => {
    if (quantity < maxQty) {
      setQuantity((q) => Math.min(maxQty, q + 1));
      setLimitHint(false);
    } else {
      triggerLimitHint();
    }
  };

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

  const stockBadgeLabel = !isAvailable
    ? getTranslation('outOfStock')
    : isLowStock && stockQty !== undefined
      ? `${getTranslation('onlyLeftPrefix')} ${stockQty} ${getTranslation('onlyLeftSuffix')}`
      : stockQty !== undefined
        ? `${getTranslation('inStock')} (${stockQty})`
        : getTranslation('inStock');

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
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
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

            {/* Left Editorial Showcase Stage */}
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
                  initial={{ opacity: 0.35, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.22 }}
                >
                  {isMediaUrl(currentMedia) && !imgFailed ? (
                    <img
                      src={resolveMediaUrl(currentMedia)}
                      alt={product.name[lang as keyof typeof product.name] || product.name.en}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className={styles.productPhoto}
                    />
                  ) : (
                    <span className={styles.emojiMedia}>
                      {!isMediaUrl(currentMedia) ? currentMedia : '✨'}
                    </span>
                  )}
                </motion.div>

                <span className={styles.skuWatermark}>#{product.id}</span>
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
                        <img
                          src={resolveMediaUrl(img)}
                          alt=""
                          referrerPolicy="no-referrer"
                          className={styles.thumbPhoto}
                        />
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
                  <span className={styles.price}>
                    {(activePrice * quantity).toLocaleString()} AMD
                  </span>
                  {hasDiscount && (
                    <span className={styles.originalPrice}>
                      {(safeBasePrice * quantity).toLocaleString()} AMD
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
                  {stockBadgeLabel}
                </span>
              </div>

              <div className={styles.divider} />

              <div className={styles.descriptionWrap}>
                {parsedScent ? (
                  <div className={styles.scentCard}>
                    <div className={styles.scentHeader}>
                      <span className={styles.scentHeaderLabel}>
                        <Droplets size={14} />
                        {getTranslation('scentProfile')}
                      </span>
                      {parsedScent.family && (
                        <span className={styles.scentFamilyBadge}>
                          {parsedScent.family}
                        </span>
                      )}
                    </div>

                    <div className={styles.scentTiers}>
                      <div className={styles.scentRow}>
                        <span className={styles.scentTierTag}>
                          {getTranslation('topNotes')}
                        </span>
                        <span className={styles.scentTierText}>{parsedScent.top}</span>
                      </div>
                      <div className={styles.scentRow}>
                        <span className={styles.scentTierTag}>
                          {getTranslation('heartNotes')}
                        </span>
                        <span className={styles.scentTierText}>{parsedScent.heart}</span>
                      </div>
                      <div className={styles.scentRow}>
                        <span className={styles.scentTierTag}>
                          {getTranslation('baseNotes')}
                        </span>
                        <span className={styles.scentTierText}>{parsedScent.base}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className={styles.descriptionCard}>
                    <p className={styles.description}>{descriptionText}</p>
                  </div>
                )}
              </div>

              <div className={styles.actionsBlock}>
                <AnimatePresence>
                  {limitHint && (
                    <motion.div
                      key="stock-limit-hint"
                      className={styles.stockLimitHint}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 2 }}
                      transition={{ duration: 0.18 }}
                    >
                      {getTranslation('maxStockHint')} <strong>{maxQty}</strong>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className={styles.actions}>
                  {isAvailable && (
                    <motion.div
                      className={styles.qtyStepper}
                      aria-label="Quantity"
                      animate={limitHint ? { x: [0, -4, 4, -3, 3, 0] } : { x: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <button
                        type="button"
                        className={`${styles.qtyBtn} ${quantity <= 1 ? styles.qtyBtnAtLimit : ''}`}
                        onClick={handleDecreaseQty}
                        aria-disabled={quantity <= 1}
                        aria-label="Decrease quantity"
                      >
                        <Minus size={14} />
                      </button>
                      <span className={styles.qtyValue}>{quantity}</span>
                      <button
                        type="button"
                        className={`${styles.qtyBtn} ${quantity >= maxQty ? styles.qtyBtnAtLimit : ''}`}
                        onClick={handleIncreaseQty}
                        aria-disabled={quantity >= maxQty}
                        aria-label="Increase quantity"
                        title={
                          quantity >= maxQty
                            ? `${getTranslation('maxStockHint')} ${maxQty}`
                            : undefined
                        }
                      >
                        <Plus size={14} />
                      </button>
                    </motion.div>
                  )}

                  <motion.button
                    type="button"
                    className={styles.addBtn}
                    onClick={handleAddToCart}
                    disabled={!isAvailable}
                    whileTap={isAvailable ? { scale: 0.98 } : undefined}
                  >
                    <ShoppingBag size={17} />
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
                        size={19}
                        fill={isFavorite ? 'var(--salmon)' : 'none'}
                        color={isFavorite ? 'var(--salmon)' : '#6e5850'}
                      />
                    </motion.div>
                    <span className={styles.likesCount}>{displayedLikes}</span>
                  </motion.button>
                </div>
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
