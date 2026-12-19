'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, X, Sparkles, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import styles from './page.module.css';
import ProductCard from '@/components/ProductCard/ProductCard';
import { useLanguage } from '@/context/LanguageContext';
import { MOCK_PRODUCTS, Product } from '@/data/mockProducts';
import ProductDetailsModal from '@/components/ProductDetailsModal/ProductDetailsModal';
import CategorySidebar from '@/components/CategorySidebar/CategorySidebar';
import { translateCategory } from '@/utils/categoryTranslations';

function ProductsPageContent() {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category');
  const subcategoryParam = searchParams.get('subcategory');
  const subsubcategoryParam = searchParams.get('subsubcategory');

  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);
  const [selectedSubsubcategory, setSelectedSubsubcategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyNew, setOnlyNew] = useState(false);
  const [sortOrder, setSortOrder] = useState<'default' | 'lowToHigh' | 'highToLow'>('default');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { lang } = useLanguage();

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      en: {
        sortByPrice: 'Sort by Price',
        defaultSort: 'Featured',
        lowToHigh: 'Price: Low to High',
        highToLow: 'Price: High to Low',
        allProducts: 'All Products',
        results: 'items',
        noProducts: 'No products match your selected filters.',
        searchPlaceholder: 'Search cosmetics, brands, categories...',
        clearAll: 'Clear all',
        newOnly: 'New Only',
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
        results: 'товаров',
        noProducts: 'Нет товаров, соответствующих выбранным фильтрам.',
        searchPlaceholder: 'Поиск косметики, брендов, категорий...',
        clearAll: 'Сбросить все',
        newOnly: 'Только новинки',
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
        results: 'ապրանք',
        noProducts: 'Ընտրված ֆիլտրերին համապատասխան ապրանքներ չկան։',
        searchPlaceholder: 'Որոնել կոսմետիկա, բրենդ, կատեգորիա...',
        clearAll: 'Մաքրել բոլորը',
        newOnly: 'Միայն նորույթներ',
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
    return translateCategory(param, lang);
  };

  useEffect(() => {
    if (categoryParam) {
      if (categoryParam.toLowerCase() === 'new') {
        setOnlyNew(true);
        setSelectedCategories([]);
      } else {
        setOnlyNew(false);
        setSelectedCategories([categoryParam]);
      }
    } else {
      setSelectedCategories([]);
      setOnlyNew(false);
    }
    setSelectedSubcategory(subcategoryParam);
    setSelectedSubsubcategory(subsubcategoryParam);
  }, [categoryParam, subcategoryParam, subsubcategoryParam]);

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
    setSelectedCategories((prev) => {
      const exists = prev.some((c) => c.toLowerCase() === cat.toLowerCase());
      return exists
        ? prev.filter((c) => c.toLowerCase() !== cat.toLowerCase())
        : [...prev, cat];
    });
  };

  const clearAllFilters = () => {
    setSelectedCategories([]);
    setSelectedSubcategory(null);
    setSelectedSubsubcategory(null);
    setSearchQuery('');
    setOnlyNew(false);
    setSortOrder('default');
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      const key = (p.category || '').toLowerCase();
      if (key) {
        counts[key] = (counts[key] || 0) + 1;
        if (key === 'skincare') {
          counts['care'] = (counts['care'] || 0) + 1;
        }
      }
    }
    return counts;
  }, [products]);

  const filteredAndSortedProducts = useMemo(() => {
    let result = products;

    if (selectedCategories.length > 0) {
      const normalizedSelected = selectedCategories.map((c) => c.toLowerCase());
      result = result.filter((p) => {
        const prodCat = (p.category || '').toLowerCase();
        if (normalizedSelected.includes(prodCat)) return true;
        if (normalizedSelected.includes('care') && prodCat === 'skincare') return true;
        return false;
      });
    }

    if (selectedSubcategory) {
      const subNorm = selectedSubcategory.toLowerCase();
      result = result.filter((p) => {
        const pAny = p as any;
        return (
          (pAny.subcategory1 || '').toLowerCase() === subNorm ||
          (pAny.subcategory2 || '').toLowerCase() === subNorm
        );
      });
    }

    if (selectedSubsubcategory) {
      const sub2Norm = selectedSubsubcategory.toLowerCase();
      result = result.filter((p) => {
        const pAny = p as any;
        return (
          (pAny.subcategory2 || '').toLowerCase() === sub2Norm ||
          (pAny.subcategory1 || '').toLowerCase() === sub2Norm
        );
      });
    }

    if (onlyNew) {
      result = result.filter((p) => Boolean((p as any).isNew));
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
      result = [...result].sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
    } else if (sortOrder === 'highToLow') {
      result = [...result].sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
    }

    return result;
  }, [products, selectedCategories, onlyNew, searchQuery, sortOrder]);

  const hasActiveFilters =
    selectedCategories.length > 0 ||
    Boolean(selectedSubcategory) ||
    Boolean(selectedSubsubcategory) ||
    searchQuery.trim().length > 0 ||
    onlyNew;

  const headingTitle = (() => {
    if (selectedSubsubcategory) return getCategoryTranslation(selectedSubsubcategory);
    if (selectedSubcategory) return getCategoryTranslation(selectedSubcategory);
    if (selectedCategories.length === 1) return getCategoryTranslation(selectedCategories[0]);
    if (onlyNew) return getTranslation('newOnly');
    return getTranslation('allProducts');
  })();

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
        <div className={styles.sidebarColumn}>
          <CategorySidebar
            selectedCategories={selectedCategories}
            onCategoryChange={handleCategoryChange}
            categoryCounts={categoryCounts}
          />
          <aside className={styles.sidebar}>
            <div className={styles.filterSection} style={{ marginBottom: 0 }}>
              <h3 className={styles.filterTitle}>{getTranslation('sortByPrice')}</h3>
              <div className={styles.sortPillList} role="radiogroup" aria-label={getTranslation('sortByPrice')}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={sortOrder === 'default'}
                  className={`${styles.sortPill} ${sortOrder === 'default' ? styles.sortPillActive : ''}`}
                  onClick={() => setSortOrder('default')}
                >
                  <ArrowUpDown size={14} />
                  <span>{getTranslation('defaultSort')}</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={sortOrder === 'lowToHigh'}
                  className={`${styles.sortPill} ${sortOrder === 'lowToHigh' ? styles.sortPillActive : ''}`}
                  onClick={() => setSortOrder('lowToHigh')}
                >
                  <ArrowUp size={14} />
                  <span>{getTranslation('lowToHigh')}</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={sortOrder === 'highToLow'}
                  className={`${styles.sortPill} ${sortOrder === 'highToLow' ? styles.sortPillActive : ''}`}
                  onClick={() => setSortOrder('highToLow')}
                >
                  <ArrowDown size={14} />
                  <span>{getTranslation('highToLow')}</span>
                </button>
              </div>
            </div>
          </aside>
        </div>

        <main className={styles.mainContent}>
          <div className={styles.catalogHeaderBar}>
            <div className={styles.titleBlock}>
              <h1 className={styles.pageTitle}>{headingTitle}</h1>
              <span className={styles.resultsBadge}>
                {filteredAndSortedProducts.length} {getTranslation('results')}
              </span>
            </div>

            <div className={styles.headerControls}>
              <button
                type="button"
                className={`${styles.newToggleBtn} ${onlyNew ? styles.newToggleActive : ''}`}
                onClick={() => setOnlyNew((prev) => !prev)}
              >
                <Sparkles size={14} />
                <span>{getTranslation('newOnly')}</span>
              </button>

              <div className={styles.searchBar}>
                <Search size={16} className={styles.searchIcon} />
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
                    <X size={14} />
                  </button>
                )}
              </div>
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
              {selectedSubcategory && (
                <button
                  type="button"
                  className={styles.filterChip}
                  onClick={() => {
                    setSelectedSubcategory(null);
                    setSelectedSubsubcategory(null);
                  }}
                >
                  <span>{getCategoryTranslation(selectedSubcategory)}</span>
                  <X size={13} />
                </button>
              )}
              {selectedSubsubcategory && (
                <button
                  type="button"
                  className={styles.filterChip}
                  onClick={() => setSelectedSubsubcategory(null)}
                >
                  <span>{getCategoryTranslation(selectedSubsubcategory)}</span>
                  <X size={13} />
                </button>
              )}
              {onlyNew && (
                <button
                  type="button"
                  className={styles.filterChip}
                  onClick={() => setOnlyNew(false)}
                >
                  <span>{getTranslation('newOnly')}</span>
                  <X size={13} />
                </button>
              )}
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
