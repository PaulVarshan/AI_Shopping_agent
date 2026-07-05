"use client";

import React, { useState } from 'react';
import styles from './ChatWindow.module.css';
import MessageBubble from './MessageBubble';
import ProductCarousel from './ProductCarousel';
import ProductCard from './ProductCard';
import ChatInput from './ChatInput';
import CartSidebar from './CartSidebar';
import HistorySidebar from './HistorySidebar';
import { useCart } from '../../context/CartContext';
import { useHistory } from '../../context/HistoryContext';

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
  const { 
    cart, setCart, 
    cartVersion, setCartVersion, 
    isSidebarOpen, setIsSidebarOpen,
    handleAddToCart, handleUpdateQuantity, handleRemoveItem 
  } = useCart();
  
  const { currentConversationId, setCurrentConversationId, fetchConversations } = useHistory();

  const [shoppingSession, setShoppingSession] = useState<any>({ stage: "DISCOVERY" });
  const [productContext, setProductContext] = useState<any>({ results: [], highlighted: [], selected: [], recommended: [] });
  const [customerProfile, setCustomerProfile] = useState<any>({ preferences: [], dislikes: [] });

  React.useEffect(() => {
    if (!currentConversationId) {
      setMessages([]);
      setShoppingSession({ stage: "DISCOVERY" });
      setProductContext({ results: [], highlighted: [], selected: [], recommended: [] });
      setCustomerProfile({ preferences: [], dislikes: [] });
      return;
    }

    const loadHistory = async () => {
      try {
        const response = await fetch(`/api/history/${currentConversationId}`);
        if (response.ok) {
          const data = await response.json();
          const loadedMessages = data.map((m: any) => ({
            id: m.id,
            text: m.content,
            time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isUser: m.role === 'user',
            products: m.role === 'assistant' && m.context ? m.context : [],
            productGroups: m.role === 'assistant' && m.context ? [{ title: "Products", products: m.context }] : []
          }));
          setMessages(loadedMessages);
        }
      } catch (error) {
        console.error("Failed to load history", error);
      }
    };
    loadHistory();
  }, [currentConversationId]);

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
        body: JSON.stringify({ 
          message: text, 
          messages: chatHistory,
          cart,
          cartVersion,
          shoppingSession,
          productContext,
          customerProfile,
          conversationId: currentConversationId
        }),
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

      // Safely update states
      if (data.cartVersion !== undefined && data.cartVersion >= cartVersion) {
        setCart(data.cart || { items: [], subtotal: 0 });
        setCartVersion(data.cartVersion);
      }
      
      if (data.shoppingSession) setShoppingSession(data.shoppingSession);
      if (data.productContext) setProductContext(data.productContext);
      if (data.customerProfile) setCustomerProfile(data.customerProfile);
      
      if (data.conversationId && data.conversationId !== currentConversationId) {
        setCurrentConversationId(data.conversationId);
        fetchConversations();
      }
      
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


  const handleSave = (product: any) => {
    handleSendMessage(`Save ${product.name} for later`);
  };

  const handleSimilar = (product: any) => {
    handleSendMessage(`Find products similar to ${product.name}`);
  };

  const handleCheckout = () => {
    setIsSidebarOpen(false);
    handleSendMessage(`Checkout`);
  };

  const totalItems = cart?.items?.reduce((acc: number, item: any) => acc + item.quantity, 0) || 0;

  return (
    <div className={styles.container}>
      
      {/* Floating Cart Button */}
      <button 
        className={styles.floatingCartBtn}
        onClick={() => setIsSidebarOpen(true)}
      >
        🛒
        {totalItems > 0 && <span className={styles.cartBadge}>{totalItems}</span>}
      </button>

      <CartSidebar 
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        cart={cart}
        onCheckout={handleCheckout}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
      />
      <HistorySidebar />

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
                    <ProductCarousel 
                      products={group.products} 
                      onAddToCart={handleAddToCart}
                      onSave={handleSave}
                      onSimilar={handleSimilar} 
                    />
                  </div>
                ))}
              </div>
            ) : msg.products && msg.products.length > 0 ? (
              <div style={{ padding: '10px 0', overflow: 'hidden' }}>
                <ProductCarousel 
                  products={msg.products} 
                  onAddToCart={handleAddToCart}
                  onSave={handleSave}
                  onSimilar={handleSimilar} 
                />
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
