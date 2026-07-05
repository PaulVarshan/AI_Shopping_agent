import React from 'react';
import styles from './ProductCard.module.css';
import { useFavorites } from '../../context/FavoritesContext';

interface ProductCardProps {
  product: any;
  isActive?: boolean;
  onClick?: () => void;
  onAddToCart?: (product: any) => void;
  onSave?: (product: any) => void;
  onSimilar?: (product: any) => void;
  style?: React.CSSProperties;
}

const ProductCard: React.FC<ProductCardProps> = ({ 
  product, 
  isActive = true, 
  onClick, 
  onAddToCart,
  onSave,
  onSimilar,
  style 
}) => {
  const { toggleFavorite, isFavorite } = useFavorites();
  const isFav = isFavorite(product.id);

  return (
    <div 
      className={`${styles.card} ${isActive ? styles.active : ''}`}
      style={style}
      onClick={onClick}
    >
      <div className={styles.imageContainer}>
        <span className={styles.kaprukaBadge}>kapruka</span>
        
        {/* Secondary Actions Overlay */}
        <div className={styles.secondaryActions}>
          <button 
            className={`${styles.iconBtn} ${isFav ? styles.favorited : ''}`} 
            title={isFav ? "Remove from Favorites" : "Save for Later"}
            onClick={(e) => { e.stopPropagation(); toggleFavorite(product); }}
          >
            {isFav ? '❤️' : '🤍'}
          </button>
          <button 
            className={styles.iconBtn} 
            title="Find Similar"
            onClick={(e) => { e.stopPropagation(); if (onSimilar) onSimilar(product); }}
          >
            🔍
          </button>
        </div>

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
            {product.price?.amount ? `RS. ${product.price.amount.toLocaleString()}` : "N/A"}
          </span>
        </div>
        
        <div className={styles.primaryAction}>
          <button 
            className={styles.addToCartBtn} 
            onClick={(e) => {
              e.stopPropagation(); // prevent card click
              if (onAddToCart) onAddToCart(product);
            }}
          >
            🛒 Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
