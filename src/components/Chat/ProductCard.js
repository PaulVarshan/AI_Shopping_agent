import React from 'react';
import styles from './ProductCard.module.css';

const ProductCard = ({ image, title, price, url }) => {
  return (
    <div style={{ width: "220px", flexShrink: 0, minHeight: "250px", backgroundColor: "white", color: "black", padding: "10px", border: "1px solid gray", borderRadius: "8px", cursor: "pointer" }} onClick={() => url && window.open(url, '_blank')}>
      <img src={image || "/placeholder.png"} alt={title} style={{ width: "100%", height: "140px", objectFit: "contain", backgroundColor: "#f0f0f0" }} />
      <h3 style={{ fontSize: "14px", margin: "10px 0 5px 0" }}>{title}</h3>
      <p style={{ fontWeight: "bold", margin: "0", color: "#3b236d" }}>{price}</p>
    </div>
  );
};

export default ProductCard;
