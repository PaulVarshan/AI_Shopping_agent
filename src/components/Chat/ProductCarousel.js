import React from 'react';
import styles from './ProductCarousel.module.css';

const ProductCarousel = ({ children }) => {
  return (
    <div className={styles.carouselContainer}>
      <div className={styles.carousel}>
        {children}
      </div>
    </div>
  );
};

export default ProductCarousel;
