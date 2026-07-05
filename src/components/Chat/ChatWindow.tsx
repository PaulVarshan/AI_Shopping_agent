"use client";

import React, { useState } from 'react';
import styles from './ChatWindow.module.css';
import MessageBubble from './MessageBubble';
import ProductCarousel from './ProductCarousel';
import ProductCard from './ProductCard';
import ChatInput from './ChatInput';

interface Message {
  id: string;
  text: string;
  time: string;
  isUser: boolean;
  products?: any[];
  productGroups?: { title: string; products: any[] }[];
}

const ChatWindow: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleSendMessage = async (text: string) => {
    // Add user message to state
    const newUserMessage: Message = {
      id: Date.now().toString(),
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isUser: true,
    };
    
    setMessages(prev => [...prev, newUserMessage]);
    setIsLoading(true);

    try {
      const chatHistory = messages.map(m => ({ role: m.isUser ? 'user' : 'assistant', content: m.text }));
      chatHistory.push({ role: 'user', content: text });

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: text, messages: chatHistory }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch response');
      }

      const data = await response.json();
      console.log("RECEIVED API DATA:", data);

      const newBotMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: data.message,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isUser: false,
        products: data.products || [],
        productGroups: data.productGroups || [],
      };

      setMessages(prev => [...prev, newBotMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "Sorry, I couldn't process your request.",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isUser: false,
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      
      <div className={styles.messagesArea}>
        {messages.map((msg, index) => (
          <React.Fragment key={msg.id}>
            <MessageBubble 
              text={msg.text}
              time={msg.time}
              isUser={msg.isUser}
            />

            {msg.productGroups && msg.productGroups.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '10px 0' }}>
                {msg.productGroups.map((group, gIdx) => (
                  <div key={gIdx} style={{ overflow: 'hidden' }}>
                    {msg.productGroups!.length > 1 && (
                      <h4 style={{ margin: '0 0 10px 0', color: '#fff', fontSize: '15px', textTransform: 'capitalize', paddingLeft: '1rem' }}>{group.title}</h4>
                    )}
                    <ProductCarousel products={group.products} />
                  </div>
                ))}
              </div>
            ) : msg.products && msg.products.length > 0 ? (
              <div style={{ padding: '10px 0', overflow: 'hidden' }}>
                <ProductCarousel products={msg.products} />
              </div>
            ) : null}
          </React.Fragment>
        ))}
        
        {isLoading && (
          <MessageBubble 
            text="Typing..."
            time=""
            isUser={false}
          />
        )}
      </div>
      
      <div className={styles.inputContainer}>
        <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
      </div>
    </div>
  );
};

export default ChatWindow;
