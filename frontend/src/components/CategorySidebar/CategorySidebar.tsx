'use client';

import React from 'react';
import styles from './CategorySidebar.module.css';
import { useLanguage } from '@/context/LanguageContext';

export const CATEGORIES = ['Brands', 'Makeup', 'Care', 'Men', 'Hair', 'Fragrance'];

interface CategorySidebarProps {
  selectedCategories: string[];
  onCategoryChange: (category: string) => void;
}

const CategorySidebar: React.FC<CategorySidebarProps> = ({ selectedCategories, onCategoryChange }) => {
  const { lang } = useLanguage();

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'en': {
        categories: 'Categories',
        Brands: 'Brands',
        Makeup: 'Makeup',
        Care: 'Care',
        Men: 'Men',
        Hair: 'Hair',
        Fragrance: 'Fragrance',
      },
      'ru': {
        categories: 'Категории',
        Brands: 'Бренды',
        Makeup: 'Макияж',
        Care: 'Уход',
        Men: 'Мужчинам',
        Hair: 'Волосы',
        Fragrance: 'Парфюмерия',
      },
      'arm': {
        categories: 'Կատեգորիաներ',
        Brands: 'Բրենդներ',
        Makeup: 'Դիմահարդարում',
        Care: 'Խնամք',
        Men: 'Տղամարդկանց',
        Hair: 'Մազեր',
        Fragrance: 'Օծանելիք',
      }
    };
    return translations[lang]?.[key] || translations['en'][key];
  };

  return (
    <aside className={styles.sidebar}>
      <div className={styles.filterSection}>
        <h3 className={styles.filterTitle}>{getTranslation('categories')}</h3>
        <div className={styles.checkboxList}>
          {CATEGORIES.map(cat => (
            <label key={cat} className={styles.checkboxItem}>
              <input 
                type="checkbox" 
                checked={selectedCategories.includes(cat)}
                onChange={() => onCategoryChange(cat)}
              />
              {getTranslation(cat)}
            </label>
          ))}
        </div>
      </div>
    </aside>
  );
};

export default CategorySidebar;
