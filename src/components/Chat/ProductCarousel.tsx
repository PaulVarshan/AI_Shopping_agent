"use client";

import React, { useState } from 'react';
import ProductCard from './ProductCard';

interface ProductCarouselProps {
  products: any[];
  onAddToCart?: (product: any) => void;
  onSave?: (product: any) => void;
  onCompare?: (product: any) => void;
  onSimilar?: (product: any) => void;
}

const ProductCarousel: React.FC<ProductCarouselProps> = ({ 
  products, 
  onAddToCart,
  onSave,
  onCompare,
  onSimilar
}) => {
  const [activeIndex, setActiveIndex] = useState(0);

  if (!products || products.length === 0) return null;

  return (
    <div style={{ position: 'relative', width: '100%', height: '360px', display: 'flex', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
      {products.map((product, index) => {
        const offset = index - activeIndex;
        
        // Hide elements that are too far away
        if (Math.abs(offset) > 3) return null;
        
        // Calculate transforms for the coverflow effect
        const translateX = offset * 180; // Slightly wider for the new card size
        const scale = 1 - Math.abs(offset) * 0.15; // Make background cards smaller
        const zIndex = 100 - Math.abs(offset);
        const opacity = Math.abs(offset) > 2 ? 0 : 1;
        const brightness = Math.abs(offset) > 0 ? 0.6 : 1;
        
        const style: React.CSSProperties = {
          position: 'absolute',
          transform: `translateX(${translateX}px) scale(${scale})`,
          zIndex,
          opacity,
          filter: `brightness(${brightness})`,
          transition: 'all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
          pointerEvents: Math.abs(offset) > 2 ? 'none' : 'auto'
        };

        const handleClick = () => {
          if (offset === 0) {
            // If it's already active, open the URL
            if (product.url) window.open(product.url, '_blank');
          } else {
            // Otherwise, bring it to the center
            setActiveIndex(index);
          }
        };

        return (
          <ProductCard 
            key={product.id || index}
            product={product}
            isActive={offset === 0}
            onClick={handleClick}
            onAddToCart={onAddToCart}
            onSave={onSave}
            onCompare={onCompare}
            onSimilar={onSimilar}
            style={style}
          />
        );
      })}
    </div>
  );
};

export default ProductCarousel;
