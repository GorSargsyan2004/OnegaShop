'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import fallbackCategoriesJson from '@/constants/categories.json';
import { registerDynamicCategoryTranslations } from '@/utils/categoryTranslations';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export interface LocalizedCategoryName {
  en: string;
  ru: string;
  arm: string;
}

export interface StoreCategoryNode {
  id: string;
  name: LocalizedCategoryName;
  href?: string;
  subcategories?: StoreCategoryNode[];
}

export interface BrandsMenuGroup {
  id: string;
  name: LocalizedCategoryName;
  sortOrder: number;
  brands: string[];
}

export interface BrandsMenuConfig {
  visible: boolean;
  name: LocalizedCategoryName;
  groups: BrandsMenuGroup[];
  ungroupedBrands: string[];
}

interface CategoriesContextValue {
  /** Visible regular catalog categories (excludes synthetic Brands entry). */
  categories: StoreCategoryNode[];
  /** Brands menu configuration (groups + ungrouped selected brands). */
  brandsMenu: BrandsMenuConfig;
  /** Combined navigation tree for MegaMenu (includes dynamic Brands entry when visible). */
  menuCategories: StoreCategoryNode[];
  isLoaded: boolean;
  refreshCategories: () => Promise<void>;
}

const FALLBACK_CATEGORIES: StoreCategoryNode[] = (
  fallbackCategoriesJson as StoreCategoryNode[]
).filter((c) => c.id !== 'brands');

const EMPTY_BRANDS_MENU: BrandsMenuConfig = {
  visible: false,
  name: { en: 'Brands', ru: 'Бренды', arm: 'Բրենդներ' },
  groups: [],
  ungroupedBrands: [],
};

function attachCategoryHrefs(nodes: StoreCategoryNode[]): StoreCategoryNode[] {
  return nodes.map((cat) => ({
    ...cat,
    href: `/products?category=${encodeURIComponent(cat.id)}`,
    subcategories: cat.subcategories?.map((sub) => ({
      ...sub,
      href: `/products?category=${encodeURIComponent(cat.id)}&subcategory=${encodeURIComponent(sub.id)}`,
      subcategories: sub.subcategories?.map((sub2) => ({
        ...sub2,
        href: `/products?category=${encodeURIComponent(cat.id)}&subcategory=${encodeURIComponent(sub.id)}&subsubcategory=${encodeURIComponent(sub2.id)}`,
      })),
    })),
  }));
}

function buildBrandsMenuNode(brandsMenu: BrandsMenuConfig): StoreCategoryNode | null {
  if (!brandsMenu.visible) return null;

  const subcategories: StoreCategoryNode[] = [];

  for (const group of brandsMenu.groups) {
    if (!group.brands.length) continue;
    subcategories.push({
      id: `brand_group_${group.id}`,
      name: group.name,
      href: `/products?brands=${encodeURIComponent(group.brands.join(','))}`,
      subcategories: group.brands.map((brandName) => ({
        id: `brand_${brandName}`,
        name: { en: brandName, ru: brandName, arm: brandName },
        href: `/products?brands=${encodeURIComponent(brandName)}`,
      })),
    });
  }

  for (const brandName of brandsMenu.ungroupedBrands) {
    subcategories.push({
      id: `brand_${brandName}`,
      name: { en: brandName, ru: brandName, arm: brandName },
      href: `/products?brands=${encodeURIComponent(brandName)}`,
    });
  }

  if (subcategories.length === 0) return null;

  return {
    id: 'brands',
    name: brandsMenu.name,
    href: '/products',
    subcategories,
  };
}

const CategoriesContext = createContext<CategoriesContextValue>({
  categories: FALLBACK_CATEGORIES,
  brandsMenu: EMPTY_BRANDS_MENU,
  menuCategories: attachCategoryHrefs(FALLBACK_CATEGORIES),
  isLoaded: false,
  refreshCategories: async () => {},
});

export function CategoriesProvider({ children }: { children: React.ReactNode }) {
  const [categories, setCategories] = useState<StoreCategoryNode[]>(FALLBACK_CATEGORIES);
  const [brandsMenu, setBrandsMenu] = useState<BrandsMenuConfig>(EMPTY_BRANDS_MENU);
  const [isLoaded, setIsLoaded] = useState(false);

  const refreshCategories = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/products/categories`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.categories)) {
        setCategories(data.categories);
      }
      if (data?.brandsMenu) {
        setBrandsMenu(data.brandsMenu);
      }
      if (data?.allTranslations) {
        registerDynamicCategoryTranslations(data.allTranslations);
      }
      setIsLoaded(true);
    } catch {
      // Fall back silently to static categories.json
    }
  }, []);

  useEffect(() => {
    refreshCategories();
  }, [refreshCategories]);

  const menuCategories = useMemo(() => {
    const withHrefs = attachCategoryHrefs(categories);
    const brandsNode = buildBrandsMenuNode(brandsMenu);
    return brandsNode ? [brandsNode, ...withHrefs] : withHrefs;
  }, [categories, brandsMenu]);

  return (
    <CategoriesContext.Provider
      value={{
        categories,
        brandsMenu,
        menuCategories,
        isLoaded,
        refreshCategories,
      }}
    >
      {children}
    </CategoriesContext.Provider>
  );
}

export function useCategories() {
  return useContext(CategoriesContext);
}
