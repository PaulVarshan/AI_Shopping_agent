import { Annotation, messagesStateReducer } from "@langchain/langgraph";
import { BaseMessage } from "@langchain/core/messages";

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
  budget: Annotation<number | null>({
    reducer: (x, y) => y ?? x,
    default: () => null,
  }),
  searchQuery: Annotation<string | null>({
    reducer: (x, y) => y ?? x,
    default: () => null,
  }),
  searchResults: Annotation<any[]>({
    reducer: (x, y) => y ?? x,
    default: () => [],
  }),
});
