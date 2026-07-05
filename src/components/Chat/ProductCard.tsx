import React from 'react';
import styles from './ProductCard.module.css';

interface ProductCardProps {
  product: any;
  isActive?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, isActive = true, onClick, style }) => {
  return (
    <div 
      className={`${styles.card} ${isActive ? styles.active : ''}`}
      style={style}
      onClick={onClick}
    >
      <div className={styles.imageContainer}>
        <span className={styles.kaprukaBadge}>kapruka</span>
        <img 
          src={product.image_url || "/placeholder.png"} 
          alt={product.name} 
          className={styles.image} 
        />
      </div>
      <div className={styles.content}>
        <h3 className={styles.title}>{product.name}</h3>
        <div className={styles.priceRow}>
          <span className={styles.price}>
            {product.price?.amount ? `RS.${product.price.amount}` : "N/A"}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
