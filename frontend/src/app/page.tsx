'use client';

import Link from "next/link";
import styles from "./page.module.css";
import ProductCard from "@/components/ProductCard/ProductCard";
import BlogCard from "@/components/BlogCard/BlogCard";
import CosmeticsPhysicsHero from "@/components/CosmeticsPhysicsHero/CosmeticsPhysicsHero";
import { useLanguage } from "@/context/LanguageContext";
import { Product } from "@/data/mockProducts";
import ProductDetailsModal from "@/components/ProductDetailsModal/ProductDetailsModal";
import BlogDetailsModal from "@/components/BlogDetailsModal/BlogDetailsModal";
import { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Sparkles, Droplets, Flower2, Scissors, Gem, Star } from "lucide-react";

const CATEGORY_PILLS = [
  { key: 'all', href: '/products', icon: Sparkles, label: { en: 'All Catalog', ru: 'Весь каталог', arm: 'Ամբողջ տեսականին' } },
  { key: 'Makeup', href: '/products?category=Makeup', icon: Gem, label: { en: 'Makeup', ru: 'Макияж', arm: 'Դիմահարդարում' } },
  { key: 'Care', href: '/products?category=Care', icon: Droplets, label: { en: 'Skincare', ru: 'Уход', arm: 'Խնամք' } },
  { key: 'Fragrance', href: '/products?category=Fragrance', icon: Flower2, label: { en: 'Fragrance', ru: 'Парфюмерия', arm: 'Օծանելիք' } },
  { key: 'Hair', href: '/products?category=Hair', icon: Scissors, label: { en: 'Hair', ru: 'Для волос', arm: 'Մազերի խնամք' } },
  { key: 'New', href: '/products?category=New', icon: Star, label: { en: 'New In', ru: 'Новинки', arm: 'Նորույթներ' } },
];

export default function Home() {
  const { lang } = useLanguage();
  const langKey = (lang === 'arm' || lang === 'ru' ? lang : 'en') as 'en' | 'ru' | 'arm';
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBlog, setSelectedBlog] = useState<any | null>(null);
  const [isBlogModalOpen, setIsBlogModalOpen] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollLeft = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: -340, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: 340, behavior: 'smooth' });
    }
  };

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      en: {
        featured: 'Featured Collections',
        blog: 'From the Blog',
        noPosts: 'No posts found.',
      },
      ru: {
        featured: 'Популярные коллекции',
        blog: 'Из нашего блога',
        noPosts: 'Публикаций пока нет.',
      },
      arm: {
        featured: 'Առաջարկվող հավաքածուներ',
        blog: 'Մեր բլոգից',
        noPosts: 'Հրապարակումներ չկան։',
      },
    };
    return translations[lang]?.[key] || translations.en[key];
  };

  const [products, setProducts] = useState<Product[]>([]);
  const [blogs, setBlogs] = useState<any[]>([]);
  const [collections, setCollections] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
        const [prodRes, blogRes, colRes] = await Promise.all([
          fetch(`${apiUrl}/api/products`),
          fetch(`${apiUrl}/api/products/blogs`),
          fetch(`${apiUrl}/api/products/collections`),
        ]);

        if (prodRes.ok) {
          const data = await prodRes.json();
          setProducts(data);
        }

        if (blogRes.ok) {
          const bData = await blogRes.json();
          setBlogs(bData);
        }

        if (colRes.ok) {
          const cData = await colRes.json();
          setCollections(cData);
        }
      } catch (err) {
        console.error("Failed to fetch data", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className={styles.page}>
      {/* Full-bleed Interactive Falling Cosmetics Hero */}
      <CosmeticsPhysicsHero />

      <div className={styles.belowHero}>
        {/* Theme-Synced Ambient Glow Atmosphere Behind Lower Sections */}
        <div className={styles.stageGlows} aria-hidden="true">
          <div className={styles.stageTopSeam} />
          <div className={`${styles.stageOrb} ${styles.stageOrbTopLeft}`} />
          <div className={`${styles.stageOrb} ${styles.stageOrbMidRight}`} />
          <div className={`${styles.stageOrb} ${styles.stageOrbCenterBeam}`} />
          <div className={`${styles.stageOrb} ${styles.stageOrbBottomLeft}`} />
        </div>

        <div className={styles.main}>
        {/* Floating Glass Category Quick-Pills */}
        <nav className={styles.quickPillsBar} aria-label="Shop by category">
          {CATEGORY_PILLS.map((pill) => {
            const Icon = pill.icon;
            return (
              <Link key={pill.key} href={pill.href} className={styles.quickPill}>
                <Icon size={15} className={styles.quickPillIcon} />
                <span>{pill.label[langKey]}</span>
              </Link>
            );
          })}
        </nav>

        {/* Featured Collections */}
        {isLoading ? (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>{getTranslation('featured')}</h2>
              <span className={styles.sectionAccentLine} aria-hidden="true" />
            </div>
            <div className={styles.grid}>
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className={styles.skeletonCard} aria-hidden="true">
                  <div className={styles.skeletonImage} />
                  <div className={styles.skeletonLineLg} />
                  <div className={styles.skeletonLineSm} />
                  <div className={styles.skeletonBtn} />
                </div>
              ))}
            </div>
          </section>
        ) : (
          <>
            {collections.map((collection) => (
              <section id={`collection-${collection.id}`} key={collection.id} className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>{collection.title[lang] || collection.title.en}</h2>
                  <span className={styles.sectionAccentLine} aria-hidden="true" />
                </div>
                <div className={styles.grid}>
                  {collection.products?.map((product: Product) => (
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
              </section>
            ))}

            {collections.length === 0 && products.length > 0 && (
              <section id="products" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>{getTranslation('featured')}</h2>
                  <span className={styles.sectionAccentLine} aria-hidden="true" />
                </div>
                <div className={styles.grid}>
                  {products.slice(0, 4).map((product) => (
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
              </section>
            )}
          </>
        )}

        {/* Blog Preview */}
        <section id="blog" className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>{getTranslation('blog')}</h2>
            <span className={styles.sectionAccentLine} aria-hidden="true" />
          </div>

          {isLoading ? (
            <div className={styles.grid}>
              {[0, 1, 2].map((idx) => (
                <div key={idx} className={styles.skeletonCard} aria-hidden="true">
                  <div className={styles.skeletonBlogImage} />
                  <div className={styles.skeletonLineSm} />
                  <div className={styles.skeletonLineLg} />
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.scrollWrapper}>
              <button
                className={`${styles.scrollButton} ${styles.scrollLeft}`}
                onClick={scrollLeft}
                aria-label="Scroll left"
              >
                <ChevronLeft size={24} />
              </button>

              <div className={styles.horizontalScroll} ref={scrollRef}>
                {[...blogs]
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .map((post) => (
                    <div key={post.id} className={styles.scrollItem}>
                      <BlogCard
                        title={post.title[lang] || post.title.en}
                        excerpt={(post.content[lang] || post.content.en).substring(0, 80) + '...'}
                        date={new Date(post.date).toLocaleDateString()}
                        imageIcon={post.images?.[0] || "📝"}
                        onClick={() => {
                          setSelectedBlog(post);
                          setIsBlogModalOpen(true);
                        }}
                      />
                    </div>
                  ))}
                {blogs.length === 0 && (
                  <p style={{ textAlign: 'center', width: '100%', color: '#7a6862' }}>
                    {getTranslation('noPosts')}
                  </p>
                )}
              </div>

              <button
                className={`${styles.scrollButton} ${styles.scrollRight}`}
                onClick={scrollRight}
                aria-label="Scroll right"
              >
                <ChevronRight size={24} />
              </button>
            </div>
          )}
        </section>
        </div>
      </div>

      <ProductDetailsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        product={selectedProduct}
      />

      <BlogDetailsModal
        isOpen={isBlogModalOpen}
        onClose={() => setIsBlogModalOpen(false)}
        post={selectedBlog}
      />
    </div>
  );
}
