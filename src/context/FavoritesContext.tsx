"use client";

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface FavoritesContextType {
  favorites: any[];
  toggleFavorite: (product: any) => void;
  isFavorite: (productId: string) => boolean;
  isModalOpen: boolean;
  setIsModalOpen: (isOpen: boolean) => void;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

export const FavoritesProvider = ({ children }: { children: ReactNode }) => {
  const [favorites, setFavorites] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load initial state
  React.useEffect(() => {
    const loadFavorites = async () => {
      // First try to load from localStorage
      const localFavs = localStorage.getItem('serene_favorites');
      if (localFavs) {
        try {
          setFavorites(JSON.parse(localFavs));
        } catch (e) {}
      }

      // Then try to load from cloud if authenticated
      try {
        const response = await fetch('/api/profile/state');
        if (response.ok) {
          const data = await response.json();
          if (data.favorites && data.favorites.length > 0) {
            setFavorites(data.favorites);
            localStorage.setItem('serene_favorites', JSON.stringify(data.favorites));
          }
        }
      } catch (error) {
        console.error("Failed to load favorites from cloud", error);
      }
      setIsInitialized(true);
    };

    loadFavorites();
  }, []);

  // Save state on change
  React.useEffect(() => {
    if (!isInitialized) return;
    
    // Save locally
    localStorage.setItem('serene_favorites', JSON.stringify(favorites));

    // Save to cloud
    const timer = setTimeout(() => {
      fetch('/api/profile/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ favorites })
      }).catch(err => console.error('Failed to sync favorites to cloud', err));
    }, 1000);

    return () => clearTimeout(timer);
  }, [favorites, isInitialized]);

  // Listen for logout
  React.useEffect(() => {
    import('../lib/supabase/client').then(({ createClient }) => {
      const supabase = createClient();
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') {
          setFavorites([]);
          localStorage.removeItem('serene_favorites');
        }
      });
      return () => subscription.unsubscribe();
    });
  }, []);

  const toggleFavorite = (product: any) => {
    setFavorites(prev => {
      const exists = prev.some(item => item.id === product.id);
      if (exists) {
        return prev.filter(item => item.id !== product.id);
      }
      return [...prev, product];
    });
  };

  const isFavorite = (productId: string) => {
    return favorites.some(item => item.id === productId);
  };

  return (
    <FavoritesContext.Provider value={{ favorites, toggleFavorite, isFavorite, isModalOpen, setIsModalOpen }}>
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (context === undefined) {
    throw new Error('useFavorites must be used within a FavoritesProvider');
  }
  return context;
};
