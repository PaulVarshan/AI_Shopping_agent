"use client";

import React from 'react';
import styles from './HistorySidebar.module.css';
import { useHistory } from '../../context/HistoryContext';

const HistorySidebar: React.FC = () => {
  const { 
    isSidebarOpen, 
    setIsSidebarOpen, 
    conversations, 
    currentConversationId, 
    setCurrentConversationId,
    deleteConversation,
    isLoading
  } = useHistory();

  if (!isSidebarOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`${styles.backdrop} ${isSidebarOpen ? styles.open : ''}`} 
        onClick={() => setIsSidebarOpen(false)}
      />
      
      {/* Sidebar */}
      <div className={`${styles.sidebar} ${isSidebarOpen ? styles.open : ''}`}>
        <div className={styles.header}>
          <h2>Chat History</h2>
          <button className={styles.closeBtn} onClick={() => setIsSidebarOpen(false)}>&times;</button>
        </div>

        <div className={styles.content}>
          <button 
            className={styles.newChatBtn}
            onClick={() => {
              setCurrentConversationId(null);
              setIsSidebarOpen(false);
            }}
          >
            + New Chat
          </button>

          {isLoading ? (
            <div className={styles.loading}>Loading history...</div>
          ) : conversations.length === 0 ? (
            <div className={styles.emptyState}>
              No past chats found.
            </div>
          ) : (
            <div className={styles.chatList}>
              {conversations.map((conv) => (
                <div 
                  key={conv.id} 
                  className={`${styles.chatItem} ${currentConversationId === conv.id ? styles.active : ''}`}
                  onClick={() => {
                    setCurrentConversationId(conv.id);
                    setIsSidebarOpen(false);
                  }}
                >
                  <div className={styles.chatInfo}>
                    <h4>{conv.title || "New Chat"}</h4>
                    <span className={styles.date}>
                      {new Date(conv.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <button 
                    className={styles.deleteBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteConversation(conv.id);
                    }}
                    title="Delete Chat"
                  >
                    &times;
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default HistorySidebar;
