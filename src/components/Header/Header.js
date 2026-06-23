import React from 'react';
import styles from './Header.module.css';
import Image from 'next/image';

const Header = () => {
  return (
    <header className={styles.header}>
      <div className={styles.logo}>
        SereneShop
      </div>
      
      <nav className={styles.nav}>
        <a href="#" className={`${styles.navLink} ${styles.active}`}>Chat</a>
        <a href="#" className={styles.navLink}>Shop</a>
        <a href="#" className={styles.navLink}>History</a>
        <a href="#" className={styles.navLink}>Settings</a>
      </nav>

      <div className={styles.controls}>
        <button className={styles.helpButton}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
        </button>
        <div className={styles.avatar}>
          <Image src="/user-avatar.png" alt="User" width={32} height={32} />
        </div>
      </div>
    </header>
  );
};

export default Header;
