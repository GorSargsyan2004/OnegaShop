'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import styles from './MegaMenu.module.css';
import categoriesData from '@/constants/categories.json';
import { useLanguage } from '@/context/LanguageContext';
import { Menu, X, ChevronRight, ChevronLeft } from 'lucide-react';

interface CategoryTranslation {
  en: string;
  ru: string;
  arm: string;
}

interface SubSubcategory {
  id: string;
  name: CategoryTranslation;
}

interface Subcategory {
  id: string;
  name: CategoryTranslation;
  subcategories?: SubSubcategory[];
}

interface Category {
  id: string;
  name: CategoryTranslation;
  subcategories?: Subcategory[];
}

const CATEGORIES = categoriesData as Category[];

const SubSubcategoryPanel = ({ 
  subcategories, 
  lang,
  categoryParam,
  subcategoryParam
}: { 
  subcategories: SubSubcategory[];
  lang: string;
  categoryParam: string;
  subcategoryParam: string;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -10 }}
      transition={{ duration: 0.2 }}
      className={styles.subSubcategoryPanel}
    >
      <div className={styles.panelContent}>
        {subcategories.map(sub => (
          <Link
            key={sub.id}
            href={`/products?category=${categoryParam}&subcategory=${subcategoryParam}&subsubcategory=${sub.id}`}
            className={styles.menuLink}
          >
            {sub.name[lang as keyof CategoryTranslation] || sub.name.en}
          </Link>
        ))}
      </div>
    </motion.div>
  );
};

const SubcategoryPanel = ({ 
  category, 
  lang, 
  activeSubcategory, 
  setActiveSubcategory,
  onHoverEntry
}: { 
  category: Category;
  lang: string;
  activeSubcategory: string | null;
  setActiveSubcategory: (id: string | null) => void;
  onHoverEntry: (id: string, isSub: boolean) => void;
}) => {
  const activeSub = category.subcategories?.find(s => s.id === activeSubcategory);

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 5 }}
      transition={{ duration: 0.2 }}
      className={styles.subcategoryPanelWrapper}
    >
      <div className={styles.subcategoryPanel}>
        <div className={styles.panelContent}>
          {category.subcategories?.map(sub => (
            <div
              key={sub.id}
              className={`${styles.menuItem} ${activeSubcategory === sub.id ? styles.active : ''}`}
              onMouseEnter={() => onHoverEntry(sub.id, true)}
            >
              <Link
                href={`/products?category=${category.id}&subcategory=${sub.id}`}
                className={styles.menuLinkWithIcon}
              >
                <span>{sub.name[lang as keyof CategoryTranslation] || sub.name.en}</span>
              </Link>
              {/* Render sub-subcategory panel here if active so it positions next to the hovered subcategory */}
              <AnimatePresence>
                {activeSubcategory === sub.id && sub.subcategories && sub.subcategories.length > 0 && (
                  <SubSubcategoryPanel 
                    subcategories={sub.subcategories} 
                    lang={lang} 
                    categoryParam={category.id}
                    subcategoryParam={sub.id}
                  />
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

export default function MegaMenu() {
  const { lang } = useLanguage();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleHoverEntry = (id: string, isSub: boolean) => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    
    hoverTimeoutRef.current = setTimeout(() => {
      if (isSub) {
        setActiveSubcategory(id);
      } else {
        if (activeCategory !== id) {
          setActiveCategory(id);
          setActiveSubcategory(null);
        }
      }
    }, 150);
  };

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    
    hoverTimeoutRef.current = setTimeout(() => {
      setActiveCategory(null);
      setActiveSubcategory(null);
    }, 300);
  };

  const handleMouseEnterContainer = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
  };
  
  const [mobileExpandedCat, setMobileExpandedCat] = useState<string | null>(null);
  const [mobileExpandedSub, setMobileExpandedSub] = useState<string | null>(null);

  const toggleMobileCat = (id: string) => {
    setMobileExpandedCat(prev => prev === id ? null : id);
    setMobileExpandedSub(null);
  };

  const toggleMobileSub = (id: string) => {
    setMobileExpandedSub(prev => prev === id ? null : id);
  };

  return (
    <>
      {/* Desktop MegaMenu */}
      <div 
        className={styles.desktopMegaMenu}
        onMouseLeave={handleMouseLeave}
        onMouseEnter={handleMouseEnterContainer}
      >
        <div className={styles.categoryColumn}>
          {CATEGORIES.map(category => (
            <div
              key={category.id}
              className={`${styles.categoryItem} ${activeCategory === category.id ? styles.active : ''}`}
              onMouseEnter={() => handleHoverEntry(category.id, false)}
            >
              <Link
                href={`/products?category=${category.id}`}
                className={styles.catLinkWithIcon}
              >
                <span>{category.name[lang as keyof CategoryTranslation] || category.name.en}</span>
              </Link>
              
              <AnimatePresence>
                {activeCategory === category.id && category.subcategories && category.subcategories.length > 0 && (
                  <div className={styles.panelContainer}>
                    <SubcategoryPanel 
                      category={category} 
                      lang={lang} 
                      activeSubcategory={activeSubcategory}
                      setActiveSubcategory={setActiveSubcategory}
                      onHoverEntry={handleHoverEntry}
                    />
                  </div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>

      {/* Mobile Drawer Trigger */}
      <div className={styles.mobileTrigger}>
        <button className={styles.iconBtn} onClick={() => setIsMobileMenuOpen(true)}>
          <Menu size={24} />
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            className={styles.mobileDrawerOverlay}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <motion.div 
              className={styles.mobileDrawer}
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.3 }}
              onClick={e => e.stopPropagation()}
            >
              <div className={styles.drawerHeader}>
                <img src="/logo.png" alt="OnegaShop" className={styles.logoImage} />
                <button className={styles.iconBtn} onClick={() => setIsMobileMenuOpen(false)}>
                  <X size={24} />
                </button>
              </div>
              
              <div className={styles.drawerContent}>
                {CATEGORIES.map(category => (
                  <div key={category.id} className={styles.mobileAccordionItem}>
                    <div className={styles.mobileAccordionHeader}>
                      <Link 
                        href={`/products?category=${category.id}`} 
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={styles.mobileLink}
                      >
                        {category.name[lang as keyof CategoryTranslation] || category.name.en}
                      </Link>
                      {category.subcategories && category.subcategories.length > 0 && (
                        <button className={styles.expandBtn} onClick={(e) => { e.stopPropagation(); toggleMobileCat(category.id); }}>
                          {mobileExpandedCat === category.id ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
                        </button>
                      )}
                    </div>
                    
                    <AnimatePresence>
                      {mobileExpandedCat === category.id && category.subcategories && (
                        <motion.div 
                          className={styles.mobileSubcategories}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                        >
                          {category.subcategories.map(sub => (
                            <div key={sub.id} className={styles.mobileSubAccordionItem}>
                              <div className={styles.mobileSubAccordionHeader}>
                                <Link 
                                  href={`/products?category=${category.id}&subcategory=${sub.id}`}
                                  onClick={() => setIsMobileMenuOpen(false)}
                                  className={styles.mobileSubLink}
                                >
                                  {sub.name[lang as keyof CategoryTranslation] || sub.name.en}
                                </Link>
                                {sub.subcategories && sub.subcategories.length > 0 && (
                                  <button className={styles.expandBtn} onClick={(e) => { e.stopPropagation(); toggleMobileSub(sub.id); }}>
                                    {mobileExpandedSub === sub.id ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
                                  </button>
                                )}
                              </div>
                              
                              <AnimatePresence>
                                {mobileExpandedSub === sub.id && sub.subcategories && (
                                  <motion.div
                                    className={styles.mobileSubSubcategories}
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                  >
                                    {sub.subcategories.map(subsub => (
                                      <Link
                                        key={subsub.id}
                                        href={`/products?category=${category.id}&subcategory=${sub.id}&subsubcategory=${subsub.id}`}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className={styles.mobileSubSubLink}
                                      >
                                        {subsub.name[lang as keyof CategoryTranslation] || subsub.name.en}
                                      </Link>
                                    ))}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
