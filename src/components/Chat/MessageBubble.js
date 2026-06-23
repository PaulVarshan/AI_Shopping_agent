import React from 'react';
import styles from './MessageBubble.module.css';

const MessageBubble = ({ text, time, isUser }) => {
  return (
    <div className={`${styles.messageContainer} ${isUser ? styles.userContainer : styles.botContainer}`}>
      <div className={`${styles.bubble} ${isUser ? styles.userBubble : styles.botBubble}`}>
        {text}
      </div>
      <div className={styles.time}>{time}</div>
    </div>
  );
};

export default MessageBubble;
