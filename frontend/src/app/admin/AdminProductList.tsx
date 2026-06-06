'use client';

import React, { useEffect, useState } from 'react';
import styles from './admin.module.css';
import { useLanguage } from '@/context/LanguageContext';
import { Edit2 } from 'lucide-react';

interface Product {
  id: number;
  name: { en: string; ru: string; arm: string };
  price: number;
  quantity: number;
  category: string;
  image?: string;
  isAvailable: boolean;
  [key: string]: any;
}

export default function AdminProductList({ onEdit }: { onEdit: (product: Product) => void }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { lang } = useLanguage();

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/products`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      } else {
        setError('Failed to fetch products');
      }
    } catch (err) {
      setError('An error occurred while fetching products.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  if (isLoading) return <div>Loading products...</div>;
  if (error) return <div className={styles.errorText}>{error}</div>;

  return (
    <div className={styles.tableContainer}>
      <table className={styles.dataTable}>
        <thead>
          <tr>
            <th>ID</th>
            <th>Image</th>
            <th>Name</th>
            <th>Category</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map(product => (
            <tr key={product.id}>
              <td>{product.id}</td>
              <td>
                {product.image ? (
                  product.image.startsWith('http') || product.image.startsWith('data:') ? (
                    <img src={product.image} alt="product" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 4 }} />
                  ) : (
                    <span style={{ fontSize: '24px' }}>{product.image}</span>
                  )
                ) : (
                  <span style={{ color: '#aaa' }}>No img</span>
                )}
              </td>
              <td>{product.name[lang as keyof typeof product.name] || product.name.en}</td>
              <td>{product.category}</td>
              <td>{product.price} AMD</td>
              <td>
                <span className={product.quantity <= 5 ? styles.lowStock : ''}>
                  {product.quantity}
                </span>
              </td>
              <td>
                {product.isAvailable ? (
                  <span className={styles.statusActive}>Active</span>
                ) : (
                  <span className={styles.statusInactive}>Inactive</span>
                )}
              </td>
              <td>
                <button className={styles.actionBtn} onClick={() => onEdit(product)}>
                  <Edit2 size={16} /> Edit
                </button>
              </td>
            </tr>
          ))}
          {products.length === 0 && (
            <tr>
              <td colSpan={8} style={{ textAlign: 'center' }}>No products found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
