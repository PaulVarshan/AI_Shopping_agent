import { Annotation, messagesStateReducer } from "@langchain/langgraph";
import { BaseMessage } from "@langchain/core/messages";

export interface ShoppingContext {
  category?: string;
  budget?: number | null;
  brand?: string;
  occasion?: string;
  
  recipient?: string;
  deliveryCity?: string;
  color?: string;
  quantity?: number;
  keywords?: string | string[];
  [key: string]: any;
}

export interface ContextUpdate {
  contextAction: 'update' | 'replace' | 'clear';
  contextData?: ShoppingContext | null;
}


export const ShoppingState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: messagesStateReducer,
    default: () => [],
  }),
  isShoppingRelated: Annotation<boolean>({
    reducer: (x, y) => y ?? x,
    default: () => true,
  }),
  intent: Annotation<{ type: string; confidence: number } | null>({
    reducer: (x, y) => y ?? x,
    default: () => null,
  }),
  language: Annotation<string>({
    reducer: (x, y) => y ?? x,
    default: () => "english",
  }),
  shoppingContext: Annotation<ShoppingContext | null, ContextUpdate | null>({
    reducer: (x, y) => {
      if (!y) return x;
      if (y.contextAction === 'clear') return null;
      if (y.contextAction === 'replace') return y.contextData || null;
      
      // For 'update' action:
      if (!x) return y.contextData || null;
      return { ...x, ...(y.contextData || {}) };
    },
    default: () => null,
  }),
  searchResults: Annotation<any[]>({
    reducer: (x, y) => y ?? x,
    default: () => [],
  }),
  pendingClarification: Annotation<{
    active: boolean;
    confidence: number;
    missingFields: string[];
    questions: { key: string; question: string }[];
  } | null>({
    reducer: (x, y) => y === undefined ? x : y,
    default: () => null,
  }),
  shoppingPlan: Annotation<{
    categories: string[];
    reasoning: string;
  } | null>({
    reducer: (x, y) => y === undefined ? x : y,
    default: () => null,
  }),
});
