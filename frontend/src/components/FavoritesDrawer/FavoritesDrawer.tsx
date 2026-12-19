'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import styles from './FavoritesDrawer.module.css';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { translateCategory } from '@/utils/categoryTranslations';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Heart, ShoppingBag, Trash2, ArrowRight } from 'lucide-react';
import { Product, MOCK_PRODUCTS } from '@/data/mockProducts';
import ProductDetailsModal from '@/components/ProductDetailsModal/ProductDetailsModal';

interface FavoritesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const isImageUrl = (val: unknown): val is string =>
  typeof val === 'string' &&
  (val.startsWith('http') || val.startsWith('/') || val.startsWith('data:'));

const FavoritesDrawer: React.FC<FavoritesDrawerProps> = ({ isOpen, onClose }) => {
  const { favorites, toggleFavorite, getLikesCount } = useAuth();
  const { lang } = useLanguage();
  const { addToCart } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      en: {
        title: 'Your Wishlist',
        saved: 'saved',
        empty: 'Your wishlist is empty',
        emptySub: 'Tap the heart on any product to save your beauty favorites here.',
        exploreBtn: 'Explore Products',
        addToCart: 'Add',
        addAll: 'Add All to Cart',
        totalValue: 'Saved total',
        loading: 'Loading your wishlist...',
      },
      ru: {
        title: 'Список желаний',
        saved: 'в избранном',
        empty: 'Ваш список желаний пуст',
        emptySub: 'Нажмите на сердечко у любого товара, чтобы сохранить его здесь.',
        exploreBtn: 'Перейти в каталог',
        addToCart: 'В корзину',
        addAll: 'Всё в корзину',
        totalValue: 'Общая сумма',
        loading: 'Загрузка избранного...',
      },
      arm: {
        title: 'Նախընտրածներ',
        saved: 'պահպանված',
        empty: 'Ձեր ցանկը դատարկ է',
        emptySub: 'Սեղմեք սրտիկի վրա ցանկացած ապրանքի մոտ՝ այն այստեղ պահպանելու համար։',
        exploreBtn: 'Դիտել ապրանքները',
        addToCart: 'Զամբյուղ',
        addAll: 'Ավելացնել բոլորը',
        totalValue: 'Ընդհանուր արժեք',
        loading: 'Բեռնվում է...',
      },
    };
    return translations[lang]?.[key] || translations.en[key];
  };

  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/products`,
        );
        if (res.ok) {
          const data = await res.json();
          setProducts(data.length > 0 ? data : MOCK_PRODUCTS);
        } else {
          setProducts(MOCK_PRODUCTS);
        }
      } catch {
        setProducts(MOCK_PRODUCTS);
      } finally {
        setIsLoading(false);
      }
    };
    if (isOpen) {
      fetchProducts();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || isModalOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, isModalOpen, onClose]);

  const favoriteProducts = favorites
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean) as Product[];

  const totalSavedValue = favoriteProducts.reduce((sum, p) => {
    const orig = Number(p.price ?? 0);
    const disc =
      p.discountPrice !== undefined && p.discountPrice !== null
        ? Number(p.discountPrice)
        : orig;
    return sum + (disc < orig ? disc : orig);
  }, 0);

  const handleQuickAdd = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    onClose();
    addToCart(product, 1);
  };

  const handleRemoveFavorite = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    toggleFavorite(product.id, product.likesCount);
  };

  const handleAddAllToCart = () => {
    if (favoriteProducts.length === 0) return;
    onClose();
    favoriteProducts.forEach((p) => addToCart(p, 1));
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              className={styles.overlay}
              onClick={onClose}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
            />
            <motion.aside
              className={styles.drawer}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 260, damping: 28 }}
              role="dialog"
              aria-modal="true"
              aria-label={getTranslation('title')}
            >
              {/* Header */}
              <div className={styles.header}>
                <div className={styles.headerTitleGroup}>
                  <span className={styles.headerIcon}>
                    <Heart size={18} fill="#E87A6A" color="#E87A6A" />
                  </span>
                  <div>
                    <h2 className={styles.title}>{getTranslation('title')}</h2>
                    {favoriteProducts.length > 0 && (
                      <span className={styles.subtitleCount}>
                        {favoriteProducts.length} {getTranslation('saved')}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className={styles.closeBtn}
                  aria-label="Close wishlist"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Content */}
              <div className={styles.content}>
                {isLoading && favoriteProducts.length === 0 ? (
                  <div className={styles.emptyState}>
                    <div className={styles.loadingSpinner} />
                    <p className={styles.emptySub}>{getTranslation('loading')}</p>
                  </div>
                ) : favoriteProducts.length > 0 ? (
                  <ul className={styles.listStack}>
                    <AnimatePresence initial={false}>
                      {favoriteProducts.map((product) => {
                        const rawImg = (product as any).image;
                        const media = rawImg || product.images?.[0] || '✨';
                        const origPrice = Number(product.price ?? 0);
                        const discPrice =
                          product.discountPrice !== undefined && product.discountPrice !== null
                            ? Number(product.discountPrice)
                            : undefined;
                        const hasDiscount = discPrice !== undefined && discPrice < origPrice;
                        const activePrice = hasDiscount ? discPrice! : origPrice;

                        return (
                          <motion.li
                            key={product.id}
                            layout
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                            className={styles.favoriteItem}
                            onClick={() => {
                              setSelectedProduct(product);
                              setIsModalOpen(true);
                            }}
                          >
                            <div className={styles.itemImagePlaceholder}>
                              {isImageUrl(media) ? (
                                <img
                                  src={media}
                                  alt={
                                    product.name[lang as keyof typeof product.name] ||
                                    product.name.en
                                  }
                                  className={styles.itemImg}
                                />
                              ) : (
                                <span className={styles.itemEmoji}>{media}</span>
                              )}
                            </div>

                            <div className={styles.itemBody}>
                              <div className={styles.itemTopRow}>
                                <div className={styles.itemTextGroup}>
                                  <span className={styles.itemCategory}>
                                    {translateCategory(product.category, lang)}
                                  </span>
                                  <span className={styles.itemName}>
                                    {product.name[lang as keyof typeof product.name] ||
                                      product.name.en}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  className={styles.unlikeBtn}
                                  onClick={(e) => handleRemoveFavorite(e, product)}
                                  aria-label="Remove from wishlist"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>

                              <div className={styles.itemBottomRow}>
                                <div className={styles.priceLikesBlock}>
                                  <div className={styles.priceGroup}>
                                    <span className={styles.itemPrice}>
                                      {activePrice.toLocaleString()} AMD
                                    </span>
                                    {hasDiscount && (
                                      <span className={styles.originalPrice}>
                                        {origPrice.toLocaleString()} AMD
                                      </span>
                                    )}
                                  </div>
                                  <span className={styles.itemLikes}>
                                    <Heart size={12} fill="#E87A6A" color="#E87A6A" />
                                    {getLikesCount(product.id, product.likesCount)}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  className={styles.quickAddBtn}
                                  onClick={(e) => handleQuickAdd(e, product)}
                                >
                                  <ShoppingBag size={13} />
                                  <span>{getTranslation('addToCart')}</span>
                                </button>
                              </div>
                            </div>
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>
                ) : (
                  <div className={styles.emptyState}>
                    <div className={styles.emptyIconCircle}>
                      <Heart size={28} />
                    </div>
                    <h3 className={styles.emptyTitle}>{getTranslation('empty')}</h3>
                    <p className={styles.emptySub}>{getTranslation('emptySub')}</p>
                    <Link
                      href="/products"
                      className={styles.emptyCtaBtn}
                      onClick={onClose}
                    >
                      <span>{getTranslation('exploreBtn')}</span>
                      <ArrowRight size={15} />
                    </Link>
                  </div>
                )}
              </div>

              {/* Footer when items exist */}
              {favoriteProducts.length > 0 && (
                <div className={styles.footer}>
                  <div className={styles.footerRow}>
                    <span className={styles.footerLabel}>{getTranslation('totalValue')}</span>
                    <span className={styles.footerValue}>
                      {totalSavedValue.toLocaleString()} AMD
                    </span>
                  </div>
                  <motion.button
                    type="button"
                    className={styles.addAllBtn}
                    onClick={handleAddAllToCart}
                    whileTap={{ scale: 0.985 }}
                  >
                    <ShoppingBag size={16} />
                    <span>{getTranslation('addAll')}</span>
                  </motion.button>
                </div>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <ProductDetailsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        product={selectedProduct}
      />
    </>
  );
};

export default FavoritesDrawer;
