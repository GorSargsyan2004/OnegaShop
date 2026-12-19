'use client';

import React from 'react';
import styles from './CategorySidebar.module.css';
import { useLanguage } from '@/context/LanguageContext';
import { translateCategory } from '@/utils/categoryTranslations';

export const CATEGORIES = ['Brands', 'Makeup', 'Care', 'Nails', 'Body', 'Hair', 'Men', 'Fragrance'];

interface CategorySidebarProps {
  selectedCategories: string[];
  onCategoryChange: (category: string) => void;
  categoryCounts?: Record<string, number>;
}

const CategorySidebar: React.FC<CategorySidebarProps> = ({
  selectedCategories,
  onCategoryChange,
  categoryCounts,
}) => {
  const { lang } = useLanguage();

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      en: {
        categories: 'Categories',
        Brands: 'Brands',
        Makeup: 'Makeup',
        Care: 'Care',
        Men: 'Men',
        Hair: 'Hair',
        Fragrance: 'Fragrance',
      },
      ru: {
        categories: 'Категории',
        Brands: 'Бренды',
        Makeup: 'Макияж',
        Care: 'Уход',
        Men: 'Мужчинам',
        Hair: 'Волосы',
        Fragrance: 'Парфюмерия',
      },
      arm: {
        categories: 'Կատեգորիաներ',
        Brands: 'Բրենդներ',
        Makeup: 'Դիմահարդարում',
        Care: 'Խնամք',
        Men: 'Տղամարդկանց',
        Hair: 'Մազերի խնամք',
        Fragrance: 'Օծանելիք',
      },
    };
    return translations[lang]?.[key] || translations.en[key];
  };

  return (
    <aside className={styles.sidebar}>
      <div className={styles.filterSection}>
        <h3 className={styles.filterTitle}>{getTranslation('categories')}</h3>
        <div className={styles.checkboxList}>
          {CATEGORIES.map((cat) => {
            const isChecked = selectedCategories.some(
              (c) => c.toLowerCase() === cat.toLowerCase(),
            );
            const count = categoryCounts?.[cat.toLowerCase()];
            return (
              <label
                key={cat}
                className={`${styles.checkboxItem} ${isChecked ? styles.checkboxItemActive : ''}`}
              >
                <span className={styles.checkboxLeft}>
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => onCategoryChange(cat)}
                  />
                  <span>{translateCategory(cat, lang)}</span>
                </span>
                {count !== undefined && <span className={styles.countBadge}>{count}</span>}
              </label>
            );
          })}
        </div>
      </div>
    </aside>
  );
};

export default CategorySidebar;
