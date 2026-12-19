'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';
import styles from './page.module.css';
import ProductCard from '@/components/ProductCard/ProductCard';
import { useLanguage } from '@/context/LanguageContext';
import { MOCK_PRODUCTS, Product } from '@/data/mockProducts';
import ProductDetailsModal from '@/components/ProductDetailsModal/ProductDetailsModal';
import CategorySidebar from '@/components/CategorySidebar/CategorySidebar';

function ProductsPageContent() {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category');

  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<string>('default');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { lang } = useLanguage();

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      en: {
        sortByPrice: 'Sort by Price',
        defaultSort: 'Default',
        lowToHigh: 'Low to High',
        highToLow: 'High to Low',
        allProducts: 'All Products',
        results: 'Results',
        noProducts: 'No products match your selected filters.',
        searchPlaceholder: 'Search cosmetics, brands, categories...',
        clearAll: 'Clear all',
        products: 'Products',
        brands: 'Brand',
        makeup: 'Makeup',
        care: 'Care',
        men: 'Men',
        hair: 'Hair',
        fragrance: 'Fragrance',
        new: 'New',
      },
      ru: {
        sortByPrice: 'Сортировка по цене',
        defaultSort: 'По умолчанию',
        lowToHigh: 'Сначала дешевые',
        highToLow: 'Сначала дорогие',
        allProducts: 'Все товары',
        results: 'Результатов',
        noProducts: 'Нет товаров, соответствующих выбранным фильтрам.',
        searchPlaceholder: 'Поиск косметики, брендов, категорий...',
        clearAll: 'Сбросить все',
        products: 'Товары',
        brands: 'Брендные',
        makeup: 'Макияжные',
        care: 'Уходовые',
        men: 'Для мужчин',
        hair: 'Для волос',
        fragrance: 'Парфюмерные',
        new: 'Новинки',
      },
      arm: {
        sortByPrice: 'Դասավորել ըստ գնի',
        defaultSort: 'Լռելյայն',
        lowToHigh: 'Էժանից թանկ',
        highToLow: 'Թանկից էժան',
        allProducts: 'Բոլոր ապրանքները',
        results: 'Արդյունքներ',
        noProducts: 'Ընտրված ֆիլտրերին համապատասխան ապրանքներ չկան։',
        searchPlaceholder: 'Որոնել կոսմետիկա, բրենդ, կատեգորիա...',
        clearAll: 'Մաքրել բոլորը',
        products: 'Ապրանքներ',
        brands: 'Բրենդային',
        makeup: 'Դիմահարդարման',
        care: 'Խնամքի',
        men: 'Տղամարդկանց',
        hair: 'Մազերի',
        fragrance: 'Օծանելիքի',
        new: 'Նորույթներ',
      },
    };
    return translations[lang]?.[key] || translations.en[key] || key;
  };

  const getCategoryTranslation = (param: string) => {
    const key = param.toLowerCase();
    const trans = getTranslation(key);
    return trans !== key ? trans : param;
  };

  useEffect(() => {
    if (categoryParam) {
      setSelectedCategories([categoryParam]);
    } else {
      setSelectedCategories([]);
    }
  }, [categoryParam]);

  useEffect(() => {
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
        console.error('Failed to fetch products', err);
        setProducts(MOCK_PRODUCTS);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const handleCategoryChange = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const clearAllFilters = () => {
    setSelectedCategories([]);
    setSearchQuery('');
    setSortOrder('default');
  };

  const filteredAndSortedProducts = useMemo(() => {
    let result = products;

    if (selectedCategories.length > 0) {
      const normalizedSelected = selectedCategories.map((c) => c.toLowerCase());
      result = result.filter((p) => {
        const pAny = p as any;
        if (normalizedSelected.includes('new') && pAny.isNew) {
          return true;
        }
        return normalizedSelected.includes((p.category || '').toLowerCase());
      });
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      result = result.filter((p) => {
        const pAny = p as any;
        const fields = [
          p.name?.en,
          p.name?.ru,
          p.name?.arm,
          p.category,
          pAny.brand,
          pAny.subcategory1,
          pAny.subcategory2,
        ];
        return fields.some((val) => typeof val === 'string' && val.toLowerCase().includes(q));
      });
    }

    if (sortOrder === 'lowToHigh') {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sortOrder === 'highToLow') {
      result = [...result].sort((a, b) => b.price - a.price);
    }

    return result;
  }, [products, selectedCategories, searchQuery, sortOrder]);

  const hasActiveFilters = selectedCategories.length > 0 || searchQuery.trim().length > 0;

  return (
    <>
      <video
        autoPlay
        loop
        muted
        playsInline
        className="background-video"
        src="/background.mp4"
      />
      <div className={styles.pageOverlay} />
      <div className={styles.container}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <CategorySidebar
            selectedCategories={selectedCategories}
            onCategoryChange={handleCategoryChange}
          />
          <aside className={styles.sidebar} style={{ top: 'auto', position: 'static' }}>
            <div className={styles.filterSection} style={{ marginBottom: 0 }}>
              <h3 className={styles.filterTitle}>{getTranslation('sortByPrice')}</h3>
              <select
                className={styles.selectInput}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              >
                <option value="default">{getTranslation('defaultSort')}</option>
                <option value="lowToHigh">{getTranslation('lowToHigh')}</option>
                <option value="highToLow">{getTranslation('highToLow')}</option>
              </select>
            </div>
          </aside>
        </div>

        <main className={styles.mainContent}>
          <div className={styles.header}>
            <div>
              <h1 className={styles.pageTitle}>
                {categoryParam
                  ? `${getCategoryTranslation(categoryParam)} ${getTranslation('products')}`
                  : getTranslation('allProducts')}
              </h1>
              <p className={styles.resultsCount}>
                {filteredAndSortedProducts.length} {getTranslation('results')}
              </p>
            </div>

            <div className={styles.searchBar}>
              <Search size={17} className={styles.searchIcon} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={getTranslation('searchPlaceholder')}
                className={styles.searchInput}
                aria-label="Search products"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className={styles.searchClearBtn}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          {hasActiveFilters && (
            <div className={styles.activeChipsBar}>
              {selectedCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={styles.filterChip}
                  onClick={() => handleCategoryChange(cat)}
                >
                  <span>{getCategoryTranslation(cat)}</span>
                  <X size={13} />
                </button>
              ))}
              {searchQuery.trim() && (
                <button
                  type="button"
                  className={styles.filterChip}
                  onClick={() => setSearchQuery('')}
                >
                  <span>&ldquo;{searchQuery.trim()}&rdquo;</span>
                  <X size={13} />
                </button>
              )}
              <button type="button" className={styles.clearAllBtn} onClick={clearAllFilters}>
                {getTranslation('clearAll')}
              </button>
            </div>
          )}

          {isLoading ? (
            <div className={styles.productGrid}>
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <div key={idx} className={styles.skeletonCard} aria-hidden="true">
                  <div className={styles.skeletonImage} />
                  <div className={styles.skeletonLineLg} />
                  <div className={styles.skeletonLineSm} />
                  <div className={styles.skeletonBtn} />
                </div>
              ))}
            </div>
          ) : filteredAndSortedProducts.length > 0 ? (
            <div className={styles.productGrid}>
              {filteredAndSortedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onClick={(p) => {
                    setSelectedProduct(p);
                    setIsModalOpen(true);
                  }}
                />
              ))}
            </div>
          ) : (
            <div className={styles.emptyState}>{getTranslation('noProducts')}</div>
          )}
        </main>
      </div>

      <ProductDetailsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        product={selectedProduct}
      />
    </>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div style={{ padding: '10rem 2rem', textAlign: 'center' }}>Loading...</div>}>
      <ProductsPageContent />
    </Suspense>
  );
}
