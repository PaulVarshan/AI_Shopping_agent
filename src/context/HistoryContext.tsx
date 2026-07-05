"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { createClient } from '../lib/supabase/client';

export interface Conversation {
  id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
}

interface HistoryContextType {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;
  conversations: Conversation[];
  fetchConversations: () => Promise<void>;
  currentConversationId: string | null;
  setCurrentConversationId: (id: string | null) => void;
  deleteConversation: (id: string) => Promise<void>;
  isLoading: boolean;
}

const HistoryContext = createContext<HistoryContextType | undefined>(undefined);

export const HistoryProvider = ({ children }: { children: ReactNode }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationIdState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // Load active chat from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('serene_active_chat');
    if (saved) {
      setCurrentConversationIdState(saved);
    }
  }, []);

  const setCurrentConversationId = (id: string | null) => {
    setCurrentConversationIdState(id);
    if (id) {
      localStorage.setItem('serene_active_chat', id);
    } else {
      localStorage.removeItem('serene_active_chat');
    }
  };
  
  const supabase = createClient();

  const fetchConversations = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/history');
      if (response.ok) {
        const data = await response.json();
        setConversations(data);
      }
    } catch (error) {
      console.error('Failed to fetch history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteConversation = async (id: string) => {
    try {
      const response = await fetch(`/api/history/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        setConversations(prev => prev.filter(c => c.id !== id));
        if (currentConversationId === id) {
          setCurrentConversationId(null);
        }
      }
    } catch (error) {
      console.error('Failed to delete conversation:', error);
    }
  };

  // Fetch when sidebar is opened or user logs in
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        fetchConversations();
      } else {
        setConversations([]);
        setCurrentConversationId(null);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (session?.user) {
          fetchConversations();
        } else {
          setConversations([]);
          setCurrentConversationId(null);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  return (
    <HistoryContext.Provider value={{ 
      isSidebarOpen, setIsSidebarOpen,
      conversations, fetchConversations,
      currentConversationId, setCurrentConversationId,
      deleteConversation, isLoading
    }}>
      {children}
    </HistoryContext.Provider>
  );
};

export const useHistory = () => {
  const context = useContext(HistoryContext);
  if (context === undefined) {
    throw new Error('useHistory must be used within a HistoryProvider');
  }
  return context;
};
