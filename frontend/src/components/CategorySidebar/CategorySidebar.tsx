'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronDown,
  ChevronRight,
  SlidersHorizontal,
  RotateCcw,
  Sparkles,
  Tag,
  PackageCheck,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Search,
  X,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useCategories } from '@/context/CategoriesContext';
import { translateCategory } from '@/utils/categoryTranslations';
import styles from './CategorySidebar.module.css';

interface TranslationMap {
  en: string;
  ru: string;
  arm: string;
}

export interface CategoryTreeNode {
  id: string;
  name: TranslationMap;
  subcategories?: CategoryTreeNode[];
}

export interface CatalogFilterState {
  categories: string[];
  subcategory: string | null;
  subsubcategory: string | null;
  brands: string[];
  minPrice: string;
  maxPrice: string;
  inStockOnly: boolean;
  onSaleOnly: boolean;
  onlyNew: boolean;
  sortOrder: 'default' | 'lowToHigh' | 'highToLow';
}

export interface FilterCounts {
  byCategory: Record<string, number>;
  bySubcategory: Record<string, number>;
  bySubsubcategory: Record<string, number>;
  byBrand: Array<{ name: string; count: number }>;
  catalogMinPrice: number;
  catalogMaxPrice: number;
}

interface CategorySidebarProps {
  filters: CatalogFilterState;
  counts: FilterCounts;
  activeFilterCount: number;
  onToggleCategory: (categoryId: string) => void;
  onSelectSubcategory: (categoryId: string, subcategoryId: string) => void;
  onSelectSubsubcategory: (categoryId: string, subcategoryId: string, subsubcategoryId: string) => void;
  onToggleBrand: (brand: string) => void;
  onPriceChange: (minPrice: string, maxPrice: string) => void;
  onToggleInStock: () => void;
  onToggleOnSale: () => void;
  onToggleOnlyNew: () => void;
  onSortChange: (sort: 'default' | 'lowToHigh' | 'highToLow') => void;
  onResetAll: () => void;
  embedded?: boolean;
  onClose?: () => void;
}

const CARE_NODE: CategoryTreeNode = {
  id: 'care',
  name: { en: 'Skincare & Care', ru: 'Уход за кожей', arm: 'Մաշկի խնամք' },
  subcategories: [
    { id: 'cleansers', name: { en: 'Cleansers', ru: 'Очищение', arm: 'Մաքրող միջոցներ' } },
    { id: 'serums', name: { en: 'Serums', ru: 'Сыворотки', arm: 'Շիճուկներ' } },
    { id: 'moisturizers', name: { en: 'Moisturizers', ru: 'Увлажнение', arm: 'Խոնավեցնող քսուքներ' } },
    { id: 'sun care', name: { en: 'Sun Care', ru: 'Защита от солнца', arm: 'Արևապաշտպան խնամք' } },
    { id: 'masks', name: { en: 'Masks', ru: 'Маски', arm: 'Դիմակներ' } },
  ],
};

const PRICE_PRESETS = [
  { id: 'under3k', min: '', max: '3000', label: { en: '≤ 3,000', ru: '≤ 3 000', arm: '≤ 3,000' } },
  { id: '3kTo10k', min: '3000', max: '10000', label: { en: '3k – 10k', ru: '3k – 10k', arm: '3k – 10k' } },
  { id: 'over10k', min: '10000', max: '', label: { en: '10,000+', ru: '10 000+', arm: '10,000+' } },
];

const CategorySidebar: React.FC<CategorySidebarProps> = ({
  filters,
  counts,
  activeFilterCount,
  onToggleCategory,
  onSelectSubcategory,
  onSelectSubsubcategory,
  onToggleBrand,
  onPriceChange,
  onToggleInStock,
  onToggleOnSale,
  onToggleOnlyNew,
  onSortChange,
  onResetAll,
  embedded = false,
  onClose,
}) => {
  const { lang } = useLanguage();
  const { categories: liveCategories } = useCategories();
  const langKey = (lang === 'arm' || lang === 'ru' ? lang : 'en') as 'en' | 'ru' | 'arm';

  const categoryTree = useMemo<CategoryTreeNode[]>(() => {
    const base = liveCategories.filter((c) => c.id !== 'brands');
    const hasCare = base.some((c) => c.id.toLowerCase() === 'care');
    if (hasCare || base.length === 0) return base;
    // Include legacy Care node only if catalog has items tagged under 'care'
    if ((counts.byCategory['care'] || 0) > 0) {
      return [base[0], CARE_NODE, ...base.slice(1)];
    }
    return base;
  }, [liveCategories, counts.byCategory]);

  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
  const [expandedSubs, setExpandedSubs] = useState<Record<string, boolean>>({});
  const [openSections, setOpenSections] = useState({
    categories: true,
    quick: true,
    price: true,
    brands: true,
    sort: true,
  });
  const [brandSearch, setBrandSearch] = useState('');

  // Auto-expand active category/subcategory branches (e.g. arriving from MegaMenu)
  useEffect(() => {
    if (filters.categories.length > 0) {
      setExpandedCats((prev) => {
        const next = { ...prev };
        for (const cat of filters.categories) {
          const norm = cat.toLowerCase() === 'skincare' ? 'care' : cat.toLowerCase();
          next[norm] = true;
        }
        return next;
      });
    }
    if (filters.subcategory) {
      setExpandedSubs((prev) => ({ ...prev, [filters.subcategory!.toLowerCase()]: true }));
    }
  }, [filters.categories, filters.subcategory]);

  const t = useMemo(() => {
    const dict: Record<'en' | 'ru' | 'arm', Record<string, string>> = {
      en: {
        filters: 'Filters',
        reset: 'Reset',
        categories: 'Categories',
        quickFilters: 'Availability & Deals',
        inStock: 'In Stock Only',
        onSale: 'On Sale',
        newArrivals: 'New Arrivals',
        priceRange: 'Price Range (AMD)',
        min: 'Min',
        max: 'Max',
        brands: 'Brands',
        searchBrands: 'Find brand...',
        sortBy: 'Sort by Price',
        defaultSort: 'Featured',
        lowToHigh: 'Price: Low to High',
        highToLow: 'Price: High to Low',
      },
      ru: {
        filters: 'Фильтры',
        reset: 'Сбросить',
        categories: 'Категории',
        quickFilters: 'Наличие и акции',
        inStock: 'В наличии',
        onSale: 'Со скидкой',
        newArrivals: 'Новинки',
        priceRange: 'Цена (AMD)',
        min: 'От',
        max: 'До',
        brands: 'Бренды',
        searchBrands: 'Найти бренд...',
        sortBy: 'Сортировка по цене',
        defaultSort: 'По умолчанию',
        lowToHigh: 'Сначала дешевые',
        highToLow: 'Сначала дорогие',
      },
      arm: {
        filters: 'Ֆիլտրեր',
        reset: 'Մաքրել',
        categories: 'Կատեգորիաներ',
        quickFilters: 'Առկայություն և զեղչեր',
        inStock: 'Միայն առկա',
        onSale: 'Զեղչված',
        newArrivals: 'Նորույթներ',
        priceRange: 'Գնի միջակայք (AMD)',
        min: 'Սկսած',
        max: 'Մինչև',
        brands: 'Բրենդներ',
        searchBrands: 'Որոնել բրենդ...',
        sortBy: 'Դասավորել ըստ գնի',
        defaultSort: 'Լռելյայն',
        lowToHigh: 'Էժանից թանկ',
        highToLow: 'Թանկից էժան',
      },
    };
    return dict[langKey];
  }, [langKey]);

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleExpandCat = (catId: string) => {
    setExpandedCats((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  const toggleExpandSub = (subId: string) => {
    setExpandedSubs((prev) => ({ ...prev, [subId]: !prev[subId] }));
  };

  const visibleBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    if (!q) return counts.byBrand;
    return counts.byBrand.filter((b) => b.name.toLowerCase().includes(q));
  }, [counts.byBrand, brandSearch]);

  const normalizedSelectedCats = filters.categories.map((c) =>
    c.toLowerCase() === 'skincare' ? 'care' : c.toLowerCase(),
  );

  return (
    <aside
      className={`${styles.sidebar} ${embedded ? styles.sidebarEmbedded : ''}`}
      aria-label={t.filters}
    >
      {/* Unified Panel Top Bar */}
      <div className={`${styles.panelHeader} ${embedded ? styles.panelHeaderEmbedded : ''}`}>
        <div className={styles.panelTitleGroup}>
          <SlidersHorizontal size={17} className={styles.panelIcon} />
          <h2 className={styles.panelTitle}>{t.filters}</h2>
          {activeFilterCount > 0 && (
            <span className={styles.activeCountBadge}>{activeFilterCount}</span>
          )}
        </div>
        <div className={styles.panelHeaderActions}>
          {activeFilterCount > 0 && (
            <button type="button" className={styles.resetBtn} onClick={onResetAll}>
              <RotateCcw size={13} />
              <span>{t.reset}</span>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              className={styles.embeddedCloseBtn}
              onClick={onClose}
              aria-label="Close filters"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* 1. 3-Level Category Accordion */}
      <div className={styles.section}>
        <button
          type="button"
          className={styles.sectionToggle}
          onClick={() => toggleSection('categories')}
          aria-expanded={openSections.categories}
        >
          <span className={styles.sectionTitle}>{t.categories}</span>
          <ChevronDown
            size={16}
            className={`${styles.chevron} ${openSections.categories ? styles.chevronOpen : ''}`}
          />
        </button>

        {openSections.categories && (
          <div className={styles.treeList}>
            {categoryTree.map((cat) => {
              const catId = cat.id.toLowerCase();
              const isChecked = normalizedSelectedCats.includes(catId);
              const isExpanded = Boolean(expandedCats[catId]);
              const catCount = counts.byCategory[catId] || 0;
              const hasSubs = Boolean(cat.subcategories && cat.subcategories.length > 0);

              return (
                <div key={cat.id} className={styles.treeGroup}>
                  <div
                    className={`${styles.treeRow} ${isChecked ? styles.treeRowActive : ''} ${
                      catCount === 0 ? styles.treeRowDimmed : ''
                    }`}
                  >
                    <label className={styles.checkboxLeft}>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => onToggleCategory(cat.id)}
                      />
                      <span className={styles.rowLabel}>{cat.name[langKey] || cat.name.en}</span>
                    </label>

                    <div className={styles.rowRight}>
                      <span className={styles.countBadge}>{catCount}</span>
                      {hasSubs && (
                        <button
                          type="button"
                          className={styles.expandToggle}
                          onClick={() => toggleExpandCat(catId)}
                          aria-label={`Expand ${cat.name[langKey]}`}
                          aria-expanded={isExpanded}
                        >
                          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>
                      )}
                    </div>
                  </div>

                  {hasSubs && isExpanded && (
                    <div className={styles.subList}>
                      {cat.subcategories!.map((sub) => {
                        const subId = sub.id.toLowerCase();
                        const isSubActive =
                          filters.subcategory?.toLowerCase() === subId && !filters.subsubcategory;
                        const isSubExpanded = Boolean(expandedSubs[subId]);
                        const subCount = counts.bySubcategory[subId] || 0;
                        const hasSubSubs = Boolean(sub.subcategories && sub.subcategories.length > 0);

                        return (
                          <div key={sub.id} className={styles.subGroup}>
                            <div
                              className={`${styles.subRow} ${isSubActive ? styles.subRowActive : ''} ${
                                subCount === 0 ? styles.treeRowDimmed : ''
                              }`}
                            >
                              <button
                                type="button"
                                className={styles.subSelectBtn}
                                onClick={() => onSelectSubcategory(cat.id, sub.id)}
                              >
                                <span>{sub.name[langKey] || sub.name.en}</span>
                              </button>
                              <div className={styles.rowRight}>
                                {subCount > 0 && <span className={styles.subCount}>{subCount}</span>}
                                {hasSubSubs && (
                                  <button
                                    type="button"
                                    className={styles.expandToggle}
                                    onClick={() => toggleExpandSub(subId)}
                                    aria-label={`Expand ${sub.name[langKey]}`}
                                    aria-expanded={isSubExpanded}
                                  >
                                    {isSubExpanded ? (
                                      <ChevronDown size={13} />
                                    ) : (
                                      <ChevronRight size={13} />
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>

                            {hasSubSubs && isSubExpanded && (
                              <div className={styles.subSubList}>
                                {sub.subcategories!.map((sub2) => {
                                  const sub2Id = sub2.id.toLowerCase();
                                  const isSub2Active =
                                    filters.subsubcategory?.toLowerCase() === sub2Id;
                                  const sub2Count = counts.bySubsubcategory[sub2Id] || 0;

                                  return (
                                    <button
                                      key={sub2.id}
                                      type="button"
                                      className={`${styles.subSubBtn} ${
                                        isSub2Active ? styles.subSubBtnActive : ''
                                      } ${sub2Count === 0 ? styles.treeRowDimmed : ''}`}
                                      onClick={() =>
                                        onSelectSubsubcategory(cat.id, sub.id, sub2.id)
                                      }
                                    >
                                      <span>{sub2.name[langKey] || sub2.name.en}</span>
                                      {sub2Count > 0 && (
                                        <span className={styles.subCount}>{sub2Count}</span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Quick Availability & Deals Toggles */}
      <div className={styles.section}>
        <button
          type="button"
          className={styles.sectionToggle}
          onClick={() => toggleSection('quick')}
          aria-expanded={openSections.quick}
        >
          <span className={styles.sectionTitle}>{t.quickFilters}</span>
          <ChevronDown
            size={16}
            className={`${styles.chevron} ${openSections.quick ? styles.chevronOpen : ''}`}
          />
        </button>

        {openSections.quick && (
          <div className={styles.quickToggles}>
            <button
              type="button"
              className={`${styles.togglePill} ${filters.inStockOnly ? styles.togglePillActive : ''}`}
              onClick={onToggleInStock}
            >
              <PackageCheck size={14} />
              <span>{t.inStock}</span>
            </button>
            <button
              type="button"
              className={`${styles.togglePill} ${filters.onSaleOnly ? styles.togglePillActive : ''}`}
              onClick={onToggleOnSale}
            >
              <Tag size={14} />
              <span>{t.onSale}</span>
            </button>
            <button
              type="button"
              className={`${styles.togglePill} ${filters.onlyNew ? styles.togglePillGold : ''}`}
              onClick={onToggleOnlyNew}
            >
              <Sparkles size={14} />
              <span>{t.newArrivals}</span>
            </button>
          </div>
        )}
      </div>

      {/* 3. Price Range (AMD) + Quick Budget Presets */}
      <div className={styles.section}>
        <button
          type="button"
          className={styles.sectionToggle}
          onClick={() => toggleSection('price')}
          aria-expanded={openSections.price}
        >
          <span className={styles.sectionTitle}>{t.priceRange}</span>
          <ChevronDown
            size={16}
            className={`${styles.chevron} ${openSections.price ? styles.chevronOpen : ''}`}
          />
        </button>

        {openSections.price && (
          <div className={styles.priceBlock}>
            <div className={styles.priceInputsRow}>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={filters.minPrice}
                onChange={(e) => onPriceChange(e.target.value, filters.maxPrice)}
                placeholder={`${t.min} (${counts.catalogMinPrice.toLocaleString()})`}
                className={styles.priceInput}
                aria-label={t.min}
              />
              <span className={styles.priceDash}>–</span>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={filters.maxPrice}
                onChange={(e) => onPriceChange(filters.minPrice, e.target.value)}
                placeholder={`${t.max} (${counts.catalogMaxPrice.toLocaleString()})`}
                className={styles.priceInput}
                aria-label={t.max}
              />
            </div>

            <div className={styles.presetRow}>
              {PRICE_PRESETS.map((preset) => {
                const isActive =
                  filters.minPrice === preset.min && filters.maxPrice === preset.max;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`${styles.presetPill} ${isActive ? styles.presetPillActive : ''}`}
                    onClick={() =>
                      isActive ? onPriceChange('', '') : onPriceChange(preset.min, preset.max)
                    }
                  >
                    {preset.label[langKey]}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 4. Dynamic Brand Filter (shown whenever products have brands) */}
      {counts.byBrand.length > 0 && (
        <div className={styles.section}>
          <button
            type="button"
            className={styles.sectionToggle}
            onClick={() => toggleSection('brands')}
            aria-expanded={openSections.brands}
          >
            <span className={styles.sectionTitle}>{t.brands}</span>
            <ChevronDown
              size={16}
              className={`${styles.chevron} ${openSections.brands ? styles.chevronOpen : ''}`}
            />
          </button>

          {openSections.brands && (
            <div className={styles.brandBlock}>
              {counts.byBrand.length > 6 && (
                <div className={styles.brandSearchWrap}>
                  <Search size={13} className={styles.brandSearchIcon} />
                  <input
                    type="text"
                    value={brandSearch}
                    onChange={(e) => setBrandSearch(e.target.value)}
                    placeholder={t.searchBrands}
                    className={styles.brandSearchInput}
                  />
                </div>
              )}

              <div className={styles.brandList}>
                {visibleBrands.map((b) => {
                  const checked = filters.brands.some(
                    (sel) => sel.toLowerCase() === b.name.toLowerCase(),
                  );
                  return (
                    <label
                      key={b.name}
                      className={`${styles.treeRow} ${checked ? styles.treeRowActive : ''}`}
                    >
                      <span className={styles.checkboxLeft}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleBrand(b.name)}
                        />
                        <span className={styles.rowLabel}>{translateCategory(b.name, lang)}</span>
                      </span>
                      <span className={styles.countBadge}>{b.count}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Sort by Price */}
      <div className={styles.sectionLast}>
        <button
          type="button"
          className={styles.sectionToggle}
          onClick={() => toggleSection('sort')}
          aria-expanded={openSections.sort}
        >
          <span className={styles.sectionTitle}>{t.sortBy}</span>
          <ChevronDown
            size={16}
            className={`${styles.chevron} ${openSections.sort ? styles.chevronOpen : ''}`}
          />
        </button>

        {openSections.sort && (
          <div className={styles.sortPillList} role="radiogroup" aria-label={t.sortBy}>
            <button
              type="button"
              role="radio"
              aria-checked={filters.sortOrder === 'default'}
              className={`${styles.sortPill} ${
                filters.sortOrder === 'default' ? styles.sortPillActive : ''
              }`}
              onClick={() => onSortChange('default')}
            >
              <ArrowUpDown size={14} />
              <span>{t.defaultSort}</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={filters.sortOrder === 'lowToHigh'}
              className={`${styles.sortPill} ${
                filters.sortOrder === 'lowToHigh' ? styles.sortPillActive : ''
              }`}
              onClick={() => onSortChange('lowToHigh')}
            >
              <ArrowUp size={14} />
              <span>{t.lowToHigh}</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={filters.sortOrder === 'highToLow'}
              className={`${styles.sortPill} ${
                filters.sortOrder === 'highToLow' ? styles.sortPillActive : ''
              }`}
              onClick={() => onSortChange('highToLow')}
            >
              <ArrowDown size={14} />
              <span>{t.highToLow}</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};

export default CategorySidebar;
