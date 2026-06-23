import React from 'react';
import styles from './ProductCard.module.css';
import Image from 'next/image';

const ProductCard = ({ image, title, price, topRated }) => {
  return (
    <div className={styles.card}>
      <div className={styles.imageContainer}>
        {topRated && <span className={styles.badge}>TOP RATED</span>}
        <Image src={image} alt={title} width={200} height={150} className={styles.image} />
      </div>
      <div className={styles.content}>
        <h3 className={styles.title}>{title}</h3>
        <div className={styles.priceRow}>
          <span className={styles.price}>{price}</span>
          <button className={styles.cartButton}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="21" r="1"></circle>
              <circle cx="20" cy="21" r="1"></circle>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
            </svg>
          </button>
        </div>
        <button className={styles.viewDetails}>View Details</button>
      </div>
    </div>
  );
};

export default ProductCard;
