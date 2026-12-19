'use client';

import React, { useEffect, useState } from 'react';
import styles from './admin.module.css';
import { useLanguage } from '@/context/LanguageContext';
import { Edit2, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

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

export default function AdminProductList({ onEdit, refreshKey }: { onEdit: (product: Product) => void, refreshKey?: number }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const { lang } = useLanguage();
  const { token } = useAuth();

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/products`);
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
  }, [refreshKey]);

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/admin/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setProducts(products.filter(p => p.id !== id));
      } else {
        alert('Failed to delete product');
      }
    } catch (e) {
      alert('Error deleting product');
    }
  };

  const filteredProducts = products.filter(p => {
    const term = searchTerm.toLowerCase();
    const nameMatches = (p.name.en?.toLowerCase().includes(term)) || 
                        (p.name.ru?.toLowerCase().includes(term)) || 
                        (p.name.arm?.toLowerCase().includes(term));
    const skuMatches = p.id.toString().includes(term);
    return nameMatches || skuMatches;
  });

  if (isLoading) return <div>Loading products...</div>;
  if (error) return <div className={styles.errorText}>{error}</div>;

  return (
    <div className={styles.tableContainer}>
      <div style={{ marginBottom: '1rem' }}>
        <input 
          type="text" 
          placeholder="Search products by Name or SKU..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(0,0,0,0.3)', color: 'white' }}
        />
      </div>
      <table className={styles.dataTable}>
        <thead>
          <tr>
            <th>SKU</th>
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
          {filteredProducts.map(product => (
            <tr key={product.id}>
              <td>{product.id}</td>
              <td>
                {product.image ? (
                  product.image.startsWith('http') || product.image.startsWith('data:') || product.image.startsWith('/') ? (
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
              <td style={{ display: 'flex', gap: '0.5rem' }}>
                <button className={styles.actionBtn} onClick={() => onEdit(product)}>
                  <Edit2 size={16} /> Edit
                </button>
                <button className={styles.actionBtn} style={{ color: '#ff4d4f' }} onClick={() => handleDelete(product.id)}>
                  <Trash2 size={16} /> Delete
                </button>
              </td>
            </tr>
          ))}
          {filteredProducts.length === 0 && (
            <tr>
              <td colSpan={8} style={{ textAlign: 'center' }}>No products found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
