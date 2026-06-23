import React from 'react';
import styles from './ChatHeader.module.css';
import Image from 'next/image';

const ChatHeader = () => {
  return (
    <div className={styles.header}>
      <div className={styles.profileInfo}>
        <div className={styles.avatarContainer}>
          <div className={styles.avatar}>
            <Image src="/bot-avatar.png" alt="SereneBot" width={40} height={40} />
          </div>
          <span className={styles.statusDot}></span>
        </div>
        <div className={styles.details}>
          <h2 className={styles.name}>SereneBot</h2>
          <span className={styles.statusText}>ONLINE</span>
        </div>
      </div>
      
      <div className={styles.actions}>
        <button className={styles.actionButton}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
        </button>
        <button className={styles.actionButton}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="1"></circle>
            <circle cx="12" cy="5" r="1"></circle>
            <circle cx="12" cy="19" r="1"></circle>
          </svg>
        </button>
      </div>
    </div>
  );
};

export default ChatHeader;
