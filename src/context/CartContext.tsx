"use client";

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface CartContextType {
  cart: any;
  setCart: React.Dispatch<React.SetStateAction<any>>;
  cartVersion: number;
  setCartVersion: React.Dispatch<React.SetStateAction<number>>;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;
  handleAddToCart: (product: any) => void;
  handleUpdateQuantity: (productId: string, quantity: number) => void;
  handleRemoveItem: (productId: string) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cart, setCart] = useState<any>({ items: [], subtotal: 0 });
  const [cartVersion, setCartVersion] = useState<number>(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load initial state
  React.useEffect(() => {
    const loadCart = async () => {
      // First try to load from localStorage for immediate feedback
      const localCart = localStorage.getItem('serene_cart');
      if (localCart) {
        try {
          setCart(JSON.parse(localCart));
        } catch (e) {}
      }

      // Then try to load from cloud if authenticated
      try {
        const response = await fetch('/api/profile/state');
        if (response.ok) {
          const data = await response.json();
          if (data.cart && data.cart.items && data.cart.items.length > 0) {
            setCart(data.cart);
            localStorage.setItem('serene_cart', JSON.stringify(data.cart));
          }
        }
      } catch (error) {
        console.error("Failed to load cart from cloud", error);
      }
      setIsInitialized(true);
    };

    loadCart();
  }, []);

  // Save state on change
  React.useEffect(() => {
    if (!isInitialized) return;
    
    // Save locally
    localStorage.setItem('serene_cart', JSON.stringify(cart));

    // Save to cloud (debounced slightly to prevent spamming)
    const timer = setTimeout(() => {
      fetch('/api/profile/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cart })
      }).catch(err => console.error('Failed to sync cart to cloud', err));
    }, 1000);

    return () => clearTimeout(timer);
  }, [cart, isInitialized]);

  // Listen for logout
  React.useEffect(() => {
    import('../lib/supabase/client').then(({ createClient }) => {
      const supabase = createClient();
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') {
          setCart({ items: [], subtotal: 0 });
          localStorage.removeItem('serene_cart');
        }
      });
      return () => subscription.unsubscribe();
    });
  }, []);

  const handleAddToCart = (product: any) => {
    setCart((prevCart: any) => {
      const newItems = [...(prevCart.items || [])];
      const existing = newItems.find((i: any) => i.product.id === product.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        newItems.push({ product, quantity: 1 });
      }
      
      const newSubtotal = newItems.reduce((acc: number, item: any) => {
        let price = typeof item.product.price === 'object' ? item.product.price.amount : item.product.price;
        if (typeof price === 'string') price = parseFloat(price.replace(/[^0-9.]/g, ''));
        return acc + ((price || 0) * item.quantity);
      }, 0);
      
      return { items: newItems, subtotal: newSubtotal };
    });
    setCartVersion((v: number) => v + 1);
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prevCart: any) => {
      const newItems = (prevCart.items || []).filter((i: any) => i.product.id !== productId);
      
      const newSubtotal = newItems.reduce((acc: number, item: any) => {
        let price = typeof item.product.price === 'object' ? item.product.price.amount : item.product.price;
        if (typeof price === 'string') price = parseFloat(price.replace(/[^0-9.]/g, ''));
        return acc + ((price || 0) * item.quantity);
      }, 0);
      
      return { items: newItems, subtotal: newSubtotal };
    });
    setCartVersion((v: number) => v + 1);
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveItem(productId);
      return;
    }

    setCart((prevCart: any) => {
      const newItems = (prevCart.items || []).map((i: any) => {
        if (i.product.id === productId) {
          return { ...i, quantity };
        }
        return i;
      });
      
      const newSubtotal = newItems.reduce((acc: number, item: any) => {
        let price = typeof item.product.price === 'object' ? item.product.price.amount : item.product.price;
        if (typeof price === 'string') price = parseFloat(price.replace(/[^0-9.]/g, ''));
        return acc + ((price || 0) * item.quantity);
      }, 0);
      
      return { items: newItems, subtotal: newSubtotal };
    });
    setCartVersion((v: number) => v + 1);
  };

  return (
    <CartContext.Provider value={{ 
      cart, setCart, 
      cartVersion, setCartVersion, 
      isSidebarOpen, setIsSidebarOpen,
      handleAddToCart, handleUpdateQuantity, handleRemoveItem 
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
