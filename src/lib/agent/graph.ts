import { Annotation, messagesStateReducer, StateGraph } from "@langchain/langgraph";
import { BaseMessage, HumanMessage, AIMessage, SystemMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";

// Define the model
const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0,
});

// 1. State Definition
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
  searchResults: Annotation<any[]>({
    reducer: (x, y) => y ?? x,
    default: () => [],
  }),
});

// Mock Database
const mockProducts = [
  { id: 1, name: "Rose Bouquet", price: 4500, category: "flowers", description: "Classic red roses, perfect for any occasion." },
  { id: 2, name: "Luxury Rose Basket", price: 8500, category: "flowers", description: "Premium arrangement of imported roses in a basket." },
  { id: 3, name: "Classic Bouquet", price: 3000, category: "flowers", description: "Simple and elegant flowers available for fast delivery." },
  { id: 4, name: "Assorted Chocolates", price: 2500, category: "chocolates", description: "A beautiful box of mixed artisan chocolates." },
  { id: 5, name: "Gaming Mouse", price: 15000, category: "electronics", description: "High precision gaming mouse with RGB." }
];

// 2. Nodes

// Node: analyzeIntent
async function analyzeIntent(state: typeof ShoppingState.State) {
  console.log("Intent Node", state);
  const lastMessage = state.messages[state.messages.length - 1].content.toString();

  const intentSchema = z.object({
    isShoppingRelated: z.boolean().describe("Whether the user's message is related to shopping, finding products, orders, or delivery."),
    intent: z.object({
      type: z.enum(["search_products", "track_order", "delivery_info", "general_chat"]).describe("The specific intent type."),
      confidence: z.number().describe("Confidence score of the intent classification (0-1)."),
    }),
    language: z.enum(["english", "sinhala", "singlish"]).describe("The language of the user's message."),
    budget: z.number().nullable().describe("The extracted budget in LKR if mentioned. Null if not mentioned."),
  });

  const structuredLlm = model.withStructuredOutput(intentSchema, {
    name: "analyze_intent",
  });

  const analysis = await structuredLlm.invoke([
    new SystemMessage("You are an intent analyzer for an AI shopping assistant in Sri Lanka. Analyze the user's latest message."),
    new HumanMessage(lastMessage)
  ]);

  return {
    isShoppingRelated: analysis.isShoppingRelated,
    intent: analysis.intent,
    language: analysis.language,
    budget: analysis.budget,
  };
}

// Node: guardrailNode
async function guardrailNode(state: typeof ShoppingState.State) {
  console.log("Guardrail Node", state);
  const language = state.language;
  let responseText = "I'm designed to help with shopping, product recommendations, and orders only.";
  
  if (language === "sinhala") {
    responseText = "මම නිර්මාණය කර ඇත්තේ සාප්පු සවාරි සහ භාණ්ඩ තෝරාගැනීමට උදවු කිරීමට පමණයි.";
  } else if (language === "singlish") {
    responseText = "Mama design karala thiyenne shopping walata saha products recommend karanna witharai.";
  }

  return { messages: [new AIMessage(responseText)] };
}

// Node: searchProducts
async function searchProducts(state: typeof ShoppingState.State) {
  console.log("Search Node", state);
  const lastMessage = state.messages[state.messages.length - 1].content.toString().toLowerCase();
  
  let results = mockProducts.filter(p => 
    lastMessage.includes(p.category) || 
    lastMessage.includes('flower') && p.category === 'flowers' ||
    lastMessage.includes('gift') && p.category === 'flowers' // rough fallback
  );
  
  if (results.length === 0) {
    results = mockProducts; // Return everything if nothing specific matches in our small mock DB
  }

  if (state.budget) {
    results = results.filter(p => p.price <= state.budget!);
  }

  return { searchResults: results };
}

// Node: recommendationEngine
async function recommendationEngine(state: typeof ShoppingState.State) {
  console.log("Recommendation Node", state);
  const resultsStr = JSON.stringify(state.searchResults, null, 2);
  const userMessage = state.messages[state.messages.length - 1].content;
  
  const prompt = `
You are an expert shopping assistant for Kapruka (a Sri Lankan e-commerce site).
The user is looking for products. Their request: "${userMessage}"
Detected Language: ${state.language}
Budget: ${state.budget ? state.budget + ' LKR' : 'Not specified'}

Here are the products found in our database that match their criteria:
${resultsStr}

Your task is to recommend the top items to the user based on these results. 
Do not just list them. Categorize them (e.g., "Best Value", "Premium Option", "Fast Delivery Option") and explain briefly WHY each fits their request.
Make it sound conversational and helpful.

Important: Reply entirely in the user's detected language (${state.language}). 
If the language is Singlish, use Singlish. If Sinhala, use Sinhala characters.
`;

  const response = await model.invoke([
    new SystemMessage(prompt)
  ]);

  return { messages: [response] };
}

// Placeholder Nodes
async function mockTrackOrder(state: typeof ShoppingState.State) {
  console.log("Track Order Node", state);
  return { messages: [new AIMessage("Order tracking is not yet fully implemented. Please check back later.")] };
}
async function mockDeliveryInfo(state: typeof ShoppingState.State) {
  console.log("Delivery Info Node", state);
  return { messages: [new AIMessage("Delivery info functionality is coming soon.")] };
}

// 3. Conditional Router
function routeAfterIntent(state: typeof ShoppingState.State) {
  if (!state.isShoppingRelated) {
    return "guardrailNode";
  }
  
  if (state.intent?.type === "search_products") {
    return "searchProducts";
  }

  if (state.intent?.type === "track_order") {
    return "mockTrackOrder";
  }

  if (state.intent?.type === "delivery_info") {
    return "mockDeliveryInfo";
  }
  
  return "guardrailNode"; // Fallback
}

// 4. Graph Construction
const workflow = new StateGraph(ShoppingState)
  .addNode("analyzeIntent", analyzeIntent)
  .addNode("guardrailNode", guardrailNode)
  .addNode("searchProducts", searchProducts)
  .addNode("recommendationEngine", recommendationEngine)
  .addNode("mockTrackOrder", mockTrackOrder)
  .addNode("mockDeliveryInfo", mockDeliveryInfo)
  
  // Define the flow
  .addEdge("__start__", "analyzeIntent")
  .addConditionalEdges("analyzeIntent", routeAfterIntent)
  .addEdge("searchProducts", "recommendationEngine")
  .addEdge("recommendationEngine", "__end__")
  .addEdge("guardrailNode", "__end__")
  .addEdge("mockTrackOrder", "__end__")
  .addEdge("mockDeliveryInfo", "__end__");

export const app = workflow.compile();
