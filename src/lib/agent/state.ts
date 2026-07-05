import { Annotation, messagesStateReducer } from "@langchain/langgraph";
import { BaseMessage } from "@langchain/core/messages";

export interface ShoppingContext {
  category?: string;
  budget?: number | null;
  minPrice?: number | null;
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
  searchPlan: Annotation<{
    objective: string;
    searchMode: string;
    shoppingStyle: string;
    goalConfidence: number;
    expectedCategories?: string[];
    constraints?: { budget?: number; gender?: string; occasion?: string; [key: string]: any; };
  } | null>({
    reducer: (x, y) => y === undefined ? x : y,
    default: () => null,
  }),
  searchBudget: Annotation<{ maxSearchRounds: number; maxMcpCalls: number; maxLlmCalls: number; }>({
    reducer: (x, y) => y ?? x,
    default: () => ({ maxSearchRounds: 2, maxMcpCalls: 12, maxLlmCalls: 4 }),
  }),
  searchHistory: Annotation<{
    searchedQueries: string[];
    shownProducts: { id: string; shownAt: string; conversationTurn: number; }[];
    attempts: {
      queries: { query: string; intent: string; expectedCategory: string; reason: string }[];
      productsFound: number;
      searchQuality: { coverage: number; relevance: number; diversity: number; novelty: number; confidence: number; failureReason?: string; };
    }[];
  }>({
    reducer: (x, y) => {
      if (!y) return x;
      // When a new y comes in, we merge it.
      // If the user wants to "expire" history on a new search objective, that logic will live in analyzeIntent or shoppingPlanner.
      // For now, we merge queries and shownProducts, and append attempts.
      return {
        searchedQueries: y.searchedQueries ? Array.from(new Set([...(x.searchedQueries || []), ...y.searchedQueries])) : x.searchedQueries,
        shownProducts: y.shownProducts ? [...(x.shownProducts || []), ...y.shownProducts] : x.shownProducts,
        attempts: y.attempts ? [...(x.attempts || []), ...y.attempts] : x.attempts,
      };
    },
    default: () => ({ searchedQueries: [], shownProducts: [], attempts: [] }),
  }),
  recommendationPlan: Annotation<{
    primaryProducts: any[];
    secondaryProducts: any[];
    bundles: { products: any[]; totalPrice: number; missingCategories: string[]; confidence: number; explanation: string; }[];
    missingItems: string[];
    talkingPoints: string[];
  } | null>({
    reducer: (x, y) => y === undefined ? x : y,
    default: () => null,
  }),
});
