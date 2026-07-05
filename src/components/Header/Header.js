"use client";

import React, { useEffect, useState } from 'react';
import styles from './Header.module.css';
import Image from 'next/image';
import { useFavorites } from '../../context/FavoritesContext';
import { useCart } from '../../context/CartContext';
import { useHistory } from '../../context/HistoryContext';
import { createClient } from '../../lib/supabase/client';

import logoImg from '../../app/icon.png';

const Header = () => {
  const { setIsModalOpen, favorites } = useFavorites();
  const { cart, setIsSidebarOpen: setIsCartOpen } = useCart();
  const { setIsSidebarOpen: setIsHistoryOpen } = useHistory();
  const [user, setUser] = useState(null);
  const supabase = createClient();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user || null);
      }
    );
    
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user || null);
    });

    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`
      }
    });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const totalCartItems = cart?.items?.reduce((acc, item) => acc + item.quantity, 0) || 0;

  return (
    <header className={styles.header}>
      <div className={styles.logo}>
        <Image src={logoImg} alt="Kapruka AI Logo" width={36} height={36} style={{ objectFit: 'contain' }} />
        Kapruka AI
      </div>
      
      <nav className={styles.nav}>
        <a href="#" className={`${styles.navLink} ${styles.active}`}>Chat</a>
        {user && (
          <a 
            href="#" 
            className={styles.navLink}
            onClick={(e) => { e.preventDefault(); setIsHistoryOpen(true); }}
          >
            History
          </a>
        )}
        <a 
          href="#" 
          className={styles.navLink}
          onClick={(e) => { e.preventDefault(); setIsModalOpen(true); }}
        >
          Favourites {favorites.length > 0 && `(${favorites.length})`}
        </a>
        <a 
          href="#" 
          className={styles.navLink}
          onClick={(e) => { e.preventDefault(); setIsCartOpen(true); }}
        >
          Cart {totalCartItems > 0 && `(${totalCartItems})`}
        </a>
      </nav>

      <div className={styles.controls}>
        <button className={styles.helpButton}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
        </button>
        {user ? (
          <div className={styles.userSection}>
            <div className={styles.avatar}>
              <Image 
                src={user.user_metadata?.avatar_url || "/user-avatar.png"} 
                alt={user.user_metadata?.full_name || "User"} 
                width={32} 
                height={32} 
                style={{ borderRadius: '50%' }}
              />
            </div>
            <button className={styles.logoutBtn} onClick={handleLogout}>Logout</button>
          </div>
        ) : (
          <button className={styles.loginBtn} onClick={handleLogin}>
            Sign In with Google
          </button>
        )}
      </div>
    </header>
  );
};

export default Header;
