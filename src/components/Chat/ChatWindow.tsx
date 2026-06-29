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
      <ChatHeader />
      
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
                  <div key={gIdx}>
                    {msg.productGroups!.length > 1 && (
                      <h4 style={{ margin: '0 0 10px 0', color: '#fff', fontSize: '15px', textTransform: 'capitalize' }}>{group.title}</h4>
                    )}
                    <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '10px', minHeight: '280px', flexShrink: 0 }}>
                      {group.products.map((product: any, idx: number) => (
                        <div 
                          key={product.id || idx} 
                          style={{
                            backgroundColor: '#2a2a35', 
                            borderRadius: '8px', 
                            width: '220px', 
                            flexShrink: 0, 
                            display: 'flex', 
                            flexDirection: 'column', 
                            overflow: 'hidden',
                            border: '1px solid rgba(255,255,255,0.1)',
                            cursor: 'pointer'
                          }}
                          onClick={() => product.url && window.open(product.url, '_blank')}
                        >
                          <div style={{ width: '100%', height: '160px', backgroundColor: '#fff', position: 'relative' }}>
                            <span style={{ position: 'absolute', bottom: 0, left: 0, backgroundColor: '#3b236d', color: '#fff', padding: '4px 8px', fontSize: '11px', fontWeight: 'bold' }}>kapruka</span>
                            <img src={product.image_url || ""} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '10px' }} />
                          </div>
                          <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <h3 style={{ fontSize: '13px', margin: 0, color: '#ccc', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{product.name}</h3>
                            <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#fff', marginTop: '4px' }}>
                              {product.price?.amount ? `RS.${product.price.amount}` : ""}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : msg.products && msg.products.length > 0 ? (
              <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', padding: '10px 0', minHeight: '280px', flexShrink: 0 }}>
                {msg.products.map((product: any, idx: number) => (
                  <div 
                    key={product.id || idx} 
                    style={{
                      backgroundColor: '#2a2a35', 
                      borderRadius: '8px', 
                      width: '220px', 
                      flexShrink: 0, 
                      display: 'flex', 
                      flexDirection: 'column', 
                      overflow: 'hidden',
                      border: '1px solid rgba(255,255,255,0.1)',
                      cursor: 'pointer'
                    }}
                    onClick={() => product.url && window.open(product.url, '_blank')}
                  >
                    <div style={{ width: '100%', height: '160px', backgroundColor: '#fff', position: 'relative' }}>
                      <span style={{ position: 'absolute', bottom: 0, left: 0, backgroundColor: '#3b236d', color: '#fff', padding: '4px 8px', fontSize: '11px', fontWeight: 'bold' }}>kapruka</span>
                      <img src={product.image_url || ""} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '10px' }} />
                    </div>
                    <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <h3 style={{ fontSize: '13px', margin: 0, color: '#ccc', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{product.name}</h3>
                      <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#fff', marginTop: '4px' }}>
                        {product.price?.amount ? `RS.${product.price.amount}` : ""}
                      </div>
                    </div>
                  </div>
                ))}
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
