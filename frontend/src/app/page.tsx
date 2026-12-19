'use client';

import styles from "./page.module.css";
import ProductCard from "@/components/ProductCard/ProductCard";
import BlogCard from "@/components/BlogCard/BlogCard";
import CosmeticsPhysicsHero from "@/components/CosmeticsPhysicsHero/CosmeticsPhysicsHero";
import { useLanguage } from "@/context/LanguageContext";
import { Product } from "@/data/mockProducts";
import ProductDetailsModal from "@/components/ProductDetailsModal/ProductDetailsModal";
import BlogDetailsModal from "@/components/BlogDetailsModal/BlogDetailsModal";
import { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Home() {
  const { lang } = useLanguage();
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
      },
      ru: {
        featured: 'Популярные коллекции',
        blog: 'Из нашего блога',
      },
      arm: {
        featured: 'Առաջարկվող հավաքածուներ',
        blog: 'Մեր բլոգից',
      },
    };
    return translations[lang]?.[key] || translations.en[key];
  };

  const [products, setProducts] = useState<Product[]>([]);
  const [blogs, setBlogs] = useState<any[]>([]);
  const [collections, setCollections] = useState<any[]>([]);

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
      }
    };
    fetchData();
  }, []);

  return (
    <div className={styles.page}>
      {/* Full-bleed Interactive Falling Cosmetics Hero */}
      <CosmeticsPhysicsHero />

      <div className={styles.main}>
        {/* Featured Collections */}
        {collections.map((collection) => (
          <section id={`collection-${collection.id}`} key={collection.id} className={styles.section}>
            <h2 className={styles.sectionTitle}>{collection.title[lang] || collection.title.en}</h2>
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
            <h2 className={styles.sectionTitle}>{getTranslation('featured')}</h2>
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

        {/* Blog Preview */}
        <section id="blog" className={styles.section}>
          <h2 className={styles.sectionTitle}>{getTranslation('blog')}</h2>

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
                  No posts found.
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
        </section>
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
