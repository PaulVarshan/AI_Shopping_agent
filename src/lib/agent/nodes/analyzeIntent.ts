import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import { ShoppingState } from "../state";

const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0,
});

export async function analyzeIntent(state: typeof ShoppingState.State) {
  console.log("Intent Node", state);
  const currentContextStr = state.shoppingContext ? JSON.stringify(state.shoppingContext) : "None";

  const intentSchema = z.object({
    isShoppingRelated: z.boolean().describe("Whether the user's message is related to shopping, finding products, orders, or delivery."),
    intent: z.object({
      type: z.enum(["search_products", "cart_management", "checkout", "track_order", "delivery_info", "general_chat", "greeting", "farewell", "smalltalk"]).describe("The specific intent type."),
      confidence: z.number().describe("Confidence score of the intent classification (0-1)."),
    }),
    language: z.enum(["english", "sinhala", "singlish"]).optional().describe("The language of the user's message."),
    contextAction: z.enum(["update", "replace", "clear", "none"]).optional().describe("How to update the shopping context. 'update' if adding filters like budget/brand to current product. 'replace' if the user asks for a completely different product category or restarts their search. 'clear' if they cancel the search entirely. 'none' if it's a greeting or smalltalk."),
    shoppingContext: z.object({
      category: z.string().optional().describe("The main product category the user wants (e.g., chocolate, shirt, flowers)."),
      budget: z.number().nullable().optional().describe("The maximum budget in LKR."),
      minPrice: z.number().nullable().optional().describe("The minimum price in LKR (e.g. 'greater than X', 'at least X')."),
      brand: z.string().optional().describe("Specific brand requested (e.g., Ferrero)."),
      occasion: z.string().optional().describe("Occasion for the product (e.g., birthday, anniversary)."),
      province: z.string().optional().describe("Delivery province if mentioned."),
      city: z.string().optional().describe("Delivery city if mentioned."),
      address: z.string().optional().describe("Exact delivery address if mentioned."),
    }).catchall(z.any()).optional().describe("The new or updated shopping parameters based on the conversation. Feel free to invent and extract any other relevant fields (like gender, usage, size, color) that the user provides."),
  });

  const structuredLlm = model.withStructuredOutput(intentSchema, {
    name: "analyze_intent",
    method: "functionCalling",
  });

  const prompt = new SystemMessage(`You are the intent analyzer and context manager for a Sri Lankan e-commerce assistant.
Analyze the user's message history to understand their current shopping intent.

CRITICAL INSTRUCTION: Pay close attention to the chronologial order of the messages. The USER'S LATEST MESSAGE (the last one in the history) ALWAYS overrides any previous budgets, filters, or categories.
If the latest message changes the budget (e.g., from 4000 to 400), you MUST output the NEW budget (400), not the old one.

Based on the message history, aggressively extract all relevant product specifications into the shoppingContext.
Do not limit yourself to category and budget. If the user mentions gender, usage, material, recipient, or ANY other detail, invent a field name (like 'usage': 'office', 'gender': 'male') and add it to the shoppingContext.
If the user provides a maximum budget (e.g., 'under 5000', 'max 2000'), extract it as 'budget' in LKR. If they provide a minimum price (e.g., 'above 1000', 'at least 5000'), extract it as 'minPrice'. Determine if the user is changing the subject to a completely new product category (use 'replace' and provide the new category), just adding a filter to the current product (use 'update' and provide the new filters), or canceling/forgetting the search (use 'clear').
Be lenient with phrasing: even if the user speaks playfully, archaically, or indirectly, classify it as a product search and mark isShoppingRelated as true.
If the user is just saying hello or greeting you, classify the intent as 'greeting'. If the user asks 'How are you?', 'What's up?', or similar small talk, classify it as 'smalltalk'. If the user says goodbye, thanks, or see you, classify it as 'farewell'. For greeting, smalltalk, and farewell intents, set isShoppingRelated to false.`);

  const analysis = await structuredLlm.invoke([prompt, ...state.messages]);
  // require('fs').writeFileSync('llm_intent.json', JSON.stringify(analysis, null, 2));

  let finalAction = analysis.contextAction;
  const newContextData = analysis.shoppingContext || {};
  const oldContext = state.shoppingContext || {};

  // 1. Validation: if category changed, force replace
  if (finalAction === 'update' && newContextData.category && oldContext.category) {
    if (newContextData.category.toLowerCase() !== oldContext.category.toLowerCase()) {
      finalAction = 'replace';
    }
  }

  // 2. Preference Preservation on Replace
  let finalContextData = { ...newContextData };
  if (finalAction === 'replace') {
    // Preserve global preferences across category replacements unless explicitly overridden
    // Note: We DO NOT preserve budget or occasion here because they are usually product-specific.
    if (finalContextData.recipient === undefined) finalContextData.recipient = oldContext.recipient;
    if (finalContextData.deliveryCity === undefined) finalContextData.deliveryCity = oldContext.deliveryCity;
  }

  return {
    isShoppingRelated: analysis.isShoppingRelated,
    intent: analysis.intent,
    language: analysis.language || "english",
    shoppingContext: {
      contextAction: finalAction,
      contextData: finalContextData
    }
  };
}
