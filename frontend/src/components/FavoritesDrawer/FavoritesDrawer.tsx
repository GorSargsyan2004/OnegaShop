'use client';

import React, { useState } from 'react';
import styles from './FavoritesDrawer.module.css';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Heart } from 'lucide-react';
import { Product, MOCK_PRODUCTS } from '@/data/mockProducts';
import ProductDetailsModal from '@/components/ProductDetailsModal/ProductDetailsModal';

interface FavoritesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const FavoritesDrawer: React.FC<FavoritesDrawerProps> = ({ isOpen, onClose }) => {
  const { favorites, getLikesCount } = useAuth();
  const { lang } = useLanguage();

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'en': {
        title: 'Your Wishlist',
        empty: 'Your wishlist is empty.',
        productId: 'Product ID'
      },
      'ru': {
        title: 'Список желаний',
        empty: 'Ваш список желаний пуст.',
        productId: 'ID продукта'
      },
      'arm': {
        title: 'Նախընտրածներ',
        empty: 'Ձեր ցանկը դատարկ է:',
        productId: 'Ապրանքի ID'
      }
    };
    return translations[lang]?.[key] || translations['en'][key];
  };

  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  React.useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/products`);
        if (res.ok) {
          const data = await res.json();
          setProducts(data.length > 0 ? data : MOCK_PRODUCTS);
        } else {
          setProducts(MOCK_PRODUCTS);
        }
      } catch (err) {
        setProducts(MOCK_PRODUCTS);
      }
    };
    if (isOpen) {
      fetchProducts();
    }
  }, [isOpen]);

  const favoriteProducts = favorites.map(id => products.find(p => p.id === id)).filter(Boolean) as Product[];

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
            />
            <motion.div
              className={styles.drawer}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              <div className={styles.header}>
                <h2>{getTranslation('title')}</h2>
                <button onClick={onClose} className={styles.closeBtn}>
                  <X size={24} />
                </button>
              </div>
              <div className={styles.content}>
                {favoriteProducts.length > 0 ? (
                  <ul>
                    {favoriteProducts.map(product => (
                      <li
                        key={product.id}
                        className={styles.favoriteItem}
                        onClick={() => {
                          setSelectedProduct(product);
                          setIsModalOpen(true);
                        }}
                      >
                        <div className={styles.itemImagePlaceholder}>
                          {((product as any).image && typeof (product as any).image === 'string' && ((product as any).image.startsWith('http') || (product as any).image.startsWith('/') || (product as any).image.startsWith('data:'))) ? (
                            <img src={(product as any).image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }} />
                          ) : (
                            <span style={{ fontSize: '2rem', position: 'relative', zIndex: 10 }}>
                              {((product as any).image) ? (product as any).image : (product.images?.[0] || '🖼️')}
                            </span>
                          )}
                        </div>
                        <div className={styles.itemDetails}>
                          <span className={styles.itemName}>
                            {product.name[lang as keyof typeof product.name] || product.name.en}
                          </span>
                          <span className={styles.itemLikes}>
                            <Heart size={14} fill="#FA8072" color="#FA8072" />
                            {getLikesCount(product.id, product.likesCount)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.emptyMessage}>{getTranslation('empty')}</p>
                )}
              </div>
            </motion.div>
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
