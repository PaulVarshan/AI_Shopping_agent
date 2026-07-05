"use client";

import React, { useEffect } from 'react';
import styles from './FavoritesModal.module.css';
import { useFavorites } from '../../context/FavoritesContext';
import ProductCard from '../Chat/ProductCard';

const FavoritesModal = () => {
  const { favorites, isModalOpen, setIsModalOpen } = useFavorites();

  // Close modal when pressing Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsModalOpen(false);
    };
    if (isModalOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, setIsModalOpen]);

  if (!isModalOpen) return null;

  return (
    <div className={styles.overlay} onClick={() => setIsModalOpen(false)}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>Your Favorites ({favorites.length})</h2>
          <button className={styles.closeBtn} onClick={() => setIsModalOpen(false)}>
            &times;
          </button>
        </div>
        
        <div className={styles.content}>
          {favorites.length === 0 ? (
            <div className={styles.emptyState}>
              <span className={styles.emptyIcon}>🤍</span>
              <p>You haven't saved any favorites yet.</p>
              <button className={styles.shopBtn} onClick={() => setIsModalOpen(false)}>
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className={styles.grid}>
              {favorites.map((product) => (
                <div key={product.id} className={styles.gridItem}>
                  <ProductCard product={product} isActive={true} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FavoritesModal;
