'use client';

import styles from "./page.module.css";
import ProductCard from "@/components/ProductCard/ProductCard";
import BlogCard from "@/components/BlogCard/BlogCard";
import { useLanguage } from "@/context/LanguageContext";
import { MOCK_PRODUCTS, Product } from "@/data/mockProducts";
import ProductDetailsModal from "@/components/ProductDetailsModal/ProductDetailsModal";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";

export default function Home() {
  const { lang } = useLanguage();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getSlogan = () => {
    switch (lang) {
      case 'arm':
        return 'Գեղեցիկը մեր աչքերով';
      case 'ru':
        return 'Красота нашими глазами';
      case 'en':
      default:
        return 'Beauty through our eyes';
    }
  };

  const getTranslation = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      'en': {
        featured: 'Featured Collections',
        blog: 'From the Blog'
      },
      'ru': {
        featured: 'Популярные коллекции',
        blog: 'Из нашего блога'
      },
      'arm': {
        featured: 'Առաջարկվող հավաքածուներ',
        blog: 'Մեր բլոգից'
      }
    };
    return translations[lang]?.[key] || translations['en'][key];
  };

  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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

  const featuredProducts = products.slice(0, 4);

  const mockPosts = [
    {
      id: 1,
      title: "Spring Skincare Guide",
      excerpt: "Discover the perfect routine for the upcoming season with our top 5 serums...",
      date: "March 8, 2026",
      icon: "🌸"
    },
    {
      id: 2,
      title: "Why Salmon & Cyan?",
      excerpt: "Exploring the aesthetic psychology behind our brand's unique color palette...",
      date: "Feb 24, 2026",
      icon: "🎨"
    },
    {
      id: 3,
      title: "Natural Glow Secrets",
      excerpt: "Learn how to achieve a natural glow with simple daily habits and the right tools...",
      date: "Jan 15, 2026",
      icon: "✨"
    },
  ];

  return (
    <main className={styles.main}>
      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <motion.div
            className={styles.sloganBox}
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
          >
            <motion.h1
              className={styles.sloganMain}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.5 }}
            >
              {getSlogan()}
            </motion.h1>
          </motion.div>
        </div>
      </section>

      {/* Featured Products */}
      <section id="products">
        <h2 className={styles.sectionTitle}>{getTranslation('featured')}</h2>
        <div className={styles.grid}>
          {featuredProducts.map(product => (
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

      {/* Blog Preview */}
      <section id="blog">
        <h2 className={styles.sectionTitle}>{getTranslation('blog')}</h2>
        <div className={styles.grid}>
          {mockPosts.map(post => (
            <BlogCard
              key={post.id}
              title={post.title}
              excerpt={post.excerpt}
              date={post.date}
              imageIcon={post.icon}
            />
          ))}
        </div>
      </section>

      <ProductDetailsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        product={selectedProduct}
      />
    </main>
  );
}
