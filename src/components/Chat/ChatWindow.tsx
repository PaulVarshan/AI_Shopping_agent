"use client";

import React, { useState } from 'react';
import styles from './ChatWindow.module.css';
import ChatHeader from './ChatHeader';
import MessageBubble from './MessageBubble';
import ProductCarousel from './ProductCarousel';
import ProductCard from './ProductCard';
import ChatInput from './ChatInput';

interface Message {
  id: string;
  text: string;
  time: string;
  isUser: boolean;
}

const ChatWindow: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "Welcome back! I'm here to help you find something calming today.",
      time: "10:24 AM",
      isUser: false,
    },
    {
      id: '2',
      text: "I'm looking for some essential oils for my office.",
      time: "10:25 AM",
      isUser: true,
    },
    {
      id: '3',
      text: "Great choice. Here are our top-rated calming scents for workspace focus:",
      time: "10:25 AM",
      isUser: false,
    }
  ]);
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
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: text }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch response');
      }

      const data = await response.json();

      const newBotMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: data.message,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isUser: false,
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
      <ChatHeader />
      
      <div className={styles.messagesArea}>
        {messages.map((msg, index) => (
          <React.Fragment key={msg.id}>
            <MessageBubble 
              text={msg.text}
              time={msg.time}
              isUser={msg.isUser}
            />
            {/* Keeping the existing static ProductCarousel after the 3rd initial message for the mock UI */}
            {index === 2 && (
              <ProductCarousel>
                <ProductCard 
                  image="/product-lavender.png"
                  title="Lavender Mist"
                  price="$24.00"
                  topRated={true}
                />
                <ProductCard 
                  image="/product-eucalyptus.png"
                  title="Eucalyptus Breeze"
                  price="$21.50"
                  topRated={false}
                />
                <ProductCard 
                  image="/product-lemon.png"
                  title="Lemon Zest Bloom"
                  price="$19.00"
                  topRated={false}
                />
              </ProductCarousel>
            )}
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
