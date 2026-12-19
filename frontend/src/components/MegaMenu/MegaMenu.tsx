'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import styles from './MegaMenu.module.css';
import categoriesData from '@/constants/categories.json';
import { useLanguage } from '@/context/LanguageContext';
import { Menu, X, ChevronRight, ChevronLeft, ArrowUpRight } from 'lucide-react';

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
  parentName,
  subcategories,
  lang,
  categoryParam,
  subcategoryParam,
  onNavigate,
}: {
  parentName: string;
  subcategories: SubSubcategory[];
  lang: string;
  categoryParam: string;
  subcategoryParam: string;
  onNavigate: () => void;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: -8, scale: 0.98 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: -6, scale: 0.98 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className={styles.subSubcategoryPanel}
    >
      <div className={styles.panelHeader}>
        <span className={styles.panelEyebrow}>{parentName}</span>
      </div>
      <div className={styles.panelContent}>
        {subcategories.map((sub) => (
          <Link
            key={sub.id}
            href={`/products?category=${categoryParam}&subcategory=${subcategoryParam}&subsubcategory=${sub.id}`}
            className={styles.menuLink}
            onClick={onNavigate}
          >
            <span className={styles.itemDot} aria-hidden="true" />
            <span className={styles.itemText}>
              {sub.name[lang as keyof CategoryTranslation] || sub.name.en}
            </span>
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
  onHoverEntry,
  onNavigate,
}: {
  category: Category;
  lang: string;
  activeSubcategory: string | null;
  onHoverEntry: (id: string, isSub: boolean) => void;
  onNavigate: () => void;
}) => {
  const viewAllLabel =
    lang === 'arm' ? 'Տեսնել բոլորը' : lang === 'ru' ? 'Смотреть все' : 'View all';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.98 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={styles.subcategoryPanelWrapper}
    >
      <div className={styles.subcategoryPanel}>
        <div className={styles.panelHeader}>
          <span className={styles.panelEyebrow}>
            {category.name[lang as keyof CategoryTranslation] || category.name.en}
          </span>
          <Link
            href={`/products?category=${category.id}`}
            className={styles.viewAllLink}
            onClick={onNavigate}
          >
            <span>{viewAllLabel}</span>
            <ArrowUpRight size={13} />
          </Link>
        </div>

        <div className={styles.panelContent}>
          {category.subcategories?.map((sub) => {
            const hasChildren = Boolean(sub.subcategories && sub.subcategories.length > 0);
            const isActive = activeSubcategory === sub.id;
            const subLabel = sub.name[lang as keyof CategoryTranslation] || sub.name.en;

            return (
              <div
                key={sub.id}
                className={`${styles.menuItem} ${isActive ? styles.active : ''}`}
                onMouseEnter={() => onHoverEntry(sub.id, true)}
              >
                <Link
                  href={`/products?category=${category.id}&subcategory=${sub.id}`}
                  className={styles.menuLinkWithIcon}
                  onClick={onNavigate}
                >
                  <span className={styles.menuLinkMain}>
                    <span className={styles.itemDot} aria-hidden="true" />
                    <span className={styles.itemText}>{subLabel}</span>
                  </span>
                  {hasChildren && <ChevronRight size={14} className={styles.subChevron} />}
                </Link>

                <AnimatePresence>
                  {isActive && hasChildren && sub.subcategories && (
                    <SubSubcategoryPanel
                      key={sub.id}
                      parentName={subLabel}
                      subcategories={sub.subcategories}
                      lang={lang}
                      categoryParam={category.id}
                      subcategoryParam={sub.id}
                      onNavigate={onNavigate}
                    />
                  )}
                </AnimatePresence>
              </div>
            );
          })}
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

  const closeDesktopMenu = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setActiveCategory(null);
    setActiveSubcategory(null);
  };

  const handleHoverEntry = (id: string, isSub: boolean) => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }

    hoverTimeoutRef.current = setTimeout(() => {
      if (isSub) {
        setActiveSubcategory(id);
      } else if (activeCategory !== id) {
        setActiveCategory(id);
        setActiveSubcategory(null);
      }
    }, 90);
  };

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }

    hoverTimeoutRef.current = setTimeout(() => {
      setActiveCategory(null);
      setActiveSubcategory(null);
    }, 240);
  };

  const handleMouseEnterContainer = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
  };

  const [mobileExpandedCat, setMobileExpandedCat] = useState<string | null>(null);
  const [mobileExpandedSub, setMobileExpandedSub] = useState<string | null>(null);

  const toggleMobileCat = (id: string) => {
    setMobileExpandedCat((prev) => (prev === id ? null : id));
    setMobileExpandedSub(null);
  };

  const toggleMobileSub = (id: string) => {
    setMobileExpandedSub((prev) => (prev === id ? null : id));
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
          {CATEGORIES.map((category) => (
            <div
              key={category.id}
              className={`${styles.categoryItem} ${activeCategory === category.id ? styles.active : ''}`}
              onMouseEnter={() => handleHoverEntry(category.id, false)}
            >
              <Link
                href={`/products?category=${category.id}`}
                className={styles.catLinkWithIcon}
                onClick={closeDesktopMenu}
              >
                <span>{category.name[lang as keyof CategoryTranslation] || category.name.en}</span>
              </Link>

              <AnimatePresence>
                {activeCategory === category.id &&
                  category.subcategories &&
                  category.subcategories.length > 0 && (
                    <div key={category.id} className={styles.panelContainer}>
                      <SubcategoryPanel
                        category={category}
                        lang={lang}
                        activeSubcategory={activeSubcategory}
                        onHoverEntry={handleHoverEntry}
                        onNavigate={closeDesktopMenu}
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
        <button
          type="button"
          className={styles.iconBtn}
          onClick={() => setIsMobileMenuOpen(true)}
          aria-label="Open menu"
        >
          <Menu size={24} />
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            key="mobile-menu-overlay"
            className={styles.mobileDrawerOverlay}
            style={{ pointerEvents: isMobileMenuOpen ? 'auto' : 'none' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, pointerEvents: 'none' }}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <motion.div
              className={styles.mobileDrawer}
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.drawerHeader}>
                <img src="/logo.png" alt="OnegaShop" className={styles.logoImage} />
                <button
                  type="button"
                  className={styles.drawerCloseBtn}
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Close menu"
                >
                  <X size={20} />
                </button>
              </div>

              <div className={styles.drawerContent}>
                {CATEGORIES.map((category) => (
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
                        <button
                          type="button"
                          className={styles.expandBtn}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleMobileCat(category.id);
                          }}
                          aria-label="Toggle subcategories"
                        >
                          {mobileExpandedCat === category.id ? (
                            <ChevronLeft size={18} />
                          ) : (
                            <ChevronRight size={18} />
                          )}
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
                          {category.subcategories.map((sub) => (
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
                                  <button
                                    type="button"
                                    className={styles.expandBtn}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleMobileSub(sub.id);
                                    }}
                                    aria-label="Toggle nested subcategories"
                                  >
                                    {mobileExpandedSub === sub.id ? (
                                      <ChevronLeft size={15} />
                                    ) : (
                                      <ChevronRight size={15} />
                                    )}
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
                                    {sub.subcategories.map((subsub) => (
                                      <Link
                                        key={subsub.id}
                                        href={`/products?category=${category.id}&subcategory=${sub.id}&subsubcategory=${subsub.id}`}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className={styles.mobileSubSubLink}
                                      >
                                        {subsub.name[lang as keyof CategoryTranslation] ||
                                          subsub.name.en}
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
