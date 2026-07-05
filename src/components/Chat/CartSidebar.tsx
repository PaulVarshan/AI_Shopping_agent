"use client";

import React from 'react';
import styles from './CartSidebar.module.css';

interface CartSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  cart: any;
  onCheckout: () => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
}

const CartSidebar: React.FC<CartSidebarProps> = ({ 
  isOpen, 
  onClose, 
  cart, 
  onCheckout,
  onUpdateQuantity,
  onRemove
}) => {
  return (
    <>
      {/* Backdrop */}
      <div 
        className={`${styles.backdrop} ${isOpen ? styles.open : ''}`} 
        onClick={onClose}
      />
      
      {/* Sidebar */}
      <div className={`${styles.sidebar} ${isOpen ? styles.open : ''}`}>
        <div className={styles.header}>
          <h2>Your Cart</h2>
          <button className={styles.closeBtn} onClick={onClose}>&times;</button>
        </div>

        <div className={styles.content}>
          {(!cart || !cart.items || cart.items.length === 0) ? (
            <div className={styles.emptyState}>
              🛒 Your cart is empty
            </div>
          ) : (
            <div className={styles.itemsList}>
              {cart.items.map((item: any, idx: number) => (
                <div key={idx} className={styles.cartItem}>
                  <img src={item.product.image_url || "/placeholder.png"} alt={item.product.name} className={styles.itemImage} />
                  <div className={styles.itemDetails}>
                    <h4>{item.product.name}</h4>
                    <div className={styles.itemPrice}>Rs. {item.product.price?.amount || item.product.price || 0}</div>
                    
                    <div className={styles.quantityControls}>
                      <button onClick={() => onUpdateQuantity(item.product.id, item.quantity - 1)}>-</button>
                      <span>{item.quantity}</span>
                      <button onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}>+</button>
                      
                      <button 
                        className={styles.removeBtn} 
                        onClick={() => onRemove(item.product.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.footer}>
          <div className={styles.subtotal}>
            <span>Subtotal:</span>
            <span>Rs. {cart?.subtotal?.toLocaleString() || 0}</span>
          </div>
          <button 
            className={styles.checkoutBtn} 
            onClick={onCheckout}
            disabled={!cart || !cart.items || cart.items.length === 0}
          >
            Proceed to Checkout
          </button>
        </div>
      </div>
    </>
  );
};

export default CartSidebar;
