'use client';

import React, { useEffect, useState } from 'react';
import styles from './admin.module.css';
import { useAuth } from '@/context/AuthContext';

interface Order {
  id: string;
  status: string;
  totalPrice: number;
  createdAt: string;
}

export default function AdminOrdersTable() {
  const { token } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchOrders = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/admin/orders`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (error) {
      console.error('Failed to fetch orders', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [token]);

  const handleApplyOrder = async (orderId: string) => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/admin/orders/${orderId}/apply`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.ok) {
        showToast(`Order ${orderId.substring(0, 8)} applied successfully!`, 'success');
        fetchOrders(); // Refresh table
      } else {
        const err = await res.json();
        showToast(err.message || 'Failed to apply order. Insufficient stock?', 'error');
      }
    } catch (error) {
      showToast('An unexpected error occurred.', 'error');
    }
  };

  if (isLoading) return <div>Loading orders...</div>;

  return (
    <div className={styles.tableContainer}>
      <table className={styles.dataTable}>
        <thead>
          <tr>
            <th>Order ID</th>
            <th>Date</th>
            <th>Total (AMD)</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {orders.length === 0 ? (
            <tr>
              <td colSpan={5} style={{ textAlign: 'center', color: '#999' }}>No orders found.</td>
            </tr>
          ) : (
            orders.map(order => (
              <tr key={order.id}>
                <td>{order.id.substring(0, 8)}...</td>
                <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                <td>{order.totalPrice}</td>
                <td>
                  <span className={`${styles.badge} ${order.status === 'PENDING' ? styles.badgePending : styles.badgeApplied}`}>
                    {order.status}
                  </span>
                </td>
                <td>
                  <button 
                    className={styles.actionBtn} 
                    onClick={() => handleApplyOrder(order.id)}
                    disabled={order.status !== 'PENDING'}
                  >
                    Apply
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {toast && (
        <div className={`${styles.toast} ${toast.type === 'success' ? styles.toastSuccess : styles.toastError}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}
