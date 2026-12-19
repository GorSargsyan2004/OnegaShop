'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import styles from './page.module.css';
import ProductCard from '@/components/ProductCard/ProductCard';
import { useLanguage } from '@/context/LanguageContext';
import { MOCK_PRODUCTS, Product } from '@/data/mockProducts';
import ProductDetailsModal from '@/components/ProductDetailsModal/ProductDetailsModal';
import CategorySidebar from '@/components/CategorySidebar/CategorySidebar';

const ALL_SUBCATEGORIES = ['Subcategory 1', 'Subcategory 2', 'Subcategory 3'];

function ProductsPageContent() {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category');
  const subcategoryParam = searchParams.get('subcategory');

  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState<string>('default');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { lang } = useLanguage();

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'en': {
        subcategories: 'Subcategories',
        sub1: 'Subcategory 1',
        sub2: 'Subcategory 2',
        sub3: 'Subcategory 3',
        sortByPrice: 'Sort by Price',
        defaultSort: 'Default',
        lowToHigh: 'Low to High',
        highToLow: 'High to Low',
        allProducts: 'All Products',
        results: 'Results',
        noProducts: 'No products match your selected filters.',
        products: 'Products',
        brands: 'Brand',
        makeup: 'Makeup',
        care: 'Care',
        men: 'Men',
        hair: 'Hair',
        fragrance: 'Fragrance',
        new: 'New'
      },
      'ru': {
        subcategories: 'Подкатегории',
        sub1: 'Подкатегория 1',
        sub2: 'Подкатегория 2',
        sub3: 'Подкатегория 3',
        sortByPrice: 'Сортировка по цене',
        defaultSort: 'По умолчанию',
        lowToHigh: 'Сначала дешевые',
        highToLow: 'Сначала дорогие',
        allProducts: 'Все товары',
        results: 'Результатов',
        noProducts: 'Нет товаров, соответствующих выбранным фильтрам.',
        products: 'Товары',
        brands: 'Брендные',
        makeup: 'Макияжные',
        care: 'Уходовые',
        men: 'Для мужчин',
        hair: 'Для волос',
        fragrance: 'Парфюмерные',
        new: 'Новинки'
      },
      'arm': {
        subcategories: 'Ենթակատեգորիաներ',
        sub1: 'Ենթակատեգորիա 1',
        sub2: 'Ենթակատեգորիա 2',
        sub3: 'Ենթակատեգորիա 3',
        sortByPrice: 'Դասավորել ըստ գնի',
        defaultSort: 'Լռելյայն',
        lowToHigh: 'Էժանից թանկ',
        highToLow: 'Թանկից էժան',
        allProducts: 'Բոլոր ապրանքները',
        results: 'Արդյունքներ',
        noProducts: 'Ընտրված ֆիլտրերին համապատասխան ապրանքներ չկան։',
        products: 'Ապրանքներ',
        brands: 'Բրենդային',
        makeup: 'Դիմահարդարման',
        care: 'Խնամքի',
        men: 'Տղամարդկանց',
        hair: 'Մազերի',
        fragrance: 'Օծանելիքի',
        new: 'Նորույթային'
      }
    };
    return translations[lang]?.[key] || translations['en'][key];
  };

  const getSubcategoryName = (sub: string) => {
    if (sub === 'Subcategory 1') return getTranslation('sub1');
    if (sub === 'Subcategory 2') return getTranslation('sub2');
    if (sub === 'Subcategory 3') return getTranslation('sub3');
    return sub;
  };

  const getCategoryTranslation = (param: string) => {
    const key = param.toLowerCase();
    const trans = getTranslation(key);
    return trans !== key ? trans : param;
  };

  // Initialize selected categories from URL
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
        console.error("Failed to fetch products", err);
        setProducts(MOCK_PRODUCTS);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const handleCategoryChange = (cat: string) => {
    setSelectedCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const filteredAndSortedProducts = useMemo(() => {
    let result = products;

    if (selectedCategories.length > 0) {
      result = result.filter(p => selectedCategories.includes(p.category));
    }

    if (sortOrder === 'lowToHigh') {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sortOrder === 'highToLow') {
      result = [...result].sort((a, b) => b.price - a.price);
    }

    return result;
  }, [products, selectedCategories, sortOrder]);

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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <CategorySidebar
            selectedCategories={selectedCategories}
            onCategoryChange={handleCategoryChange}
          />
          <aside className={styles.sidebar} style={{ top: 'auto', position: 'static' }}>
            <div className={styles.filterSection}>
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
            <h1 className={styles.pageTitle}>
              {categoryParam ? `${getCategoryTranslation(categoryParam)} ${getTranslation('products')}` : getTranslation('allProducts')}
            </h1>
            <p>{filteredAndSortedProducts.length} {getTranslation('results')}</p>
          </div>

          {filteredAndSortedProducts.length > 0 ? (
            <div className={styles.productGrid}>
              {filteredAndSortedProducts.map(product => (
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
            <div className={styles.emptyState}>
              {getTranslation('noProducts')}
            </div>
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
    <Suspense fallback={<div>Loading...</div>}>
      <ProductsPageContent />
    </Suspense>
  );
}
