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
      type: z.enum(["search_products", "track_order", "delivery_info", "general_chat", "greeting", "farewell", "smalltalk"]).describe("The specific intent type."),
      confidence: z.number().describe("Confidence score of the intent classification (0-1)."),
    }),
    language: z.enum(["english", "sinhala", "singlish"]).optional().describe("The language of the user's message."),
    contextAction: z.enum(["update", "replace", "clear", "none"]).optional().describe("How to update the shopping context. 'update' if adding filters like budget/brand to current product. 'replace' if the user asks for a completely different product category. 'clear' if they cancel the search entirely. 'none' if it's a greeting or smalltalk."),
    shoppingContext: z.object({
      category: z.string().optional().describe("The main product category the user wants (e.g., chocolate, shirt, flowers)."),
      budget: z.number().nullable().optional().describe("The maximum budget in LKR."),
      brand: z.string().optional().describe("Specific brand requested (e.g., Ferrero)."),
      occasion: z.string().optional().describe("Occasion for the product (e.g., birthday, anniversary)."),
    }).optional().describe("The new or updated shopping parameters based on the conversation."),
  });

  const structuredLlm = model.withStructuredOutput(intentSchema, {
    name: "analyze_intent",
    method: "functionCalling",
  });

  const prompt = new SystemMessage(`You are an intent analyzer for an AI shopping assistant in Sri Lanka.
Analyze the user's request in the context of the entire conversation.

Current Shopping Context:
${currentContextStr}

Determine if the user is changing the subject to a completely new product category (use 'replace' and provide the new category), just adding a filter like a budget or brand to the current product (use 'update' and provide the new filters), or canceling/forgetting the search (use 'clear').
Be lenient with phrasing: even if the user speaks playfully, archaically, or indirectly, classify it as a product search and mark isShoppingRelated as true.
If the user is just saying hello or greeting you, classify the intent as 'greeting'. If the user asks 'How are you?', 'What's up?', or similar small talk, classify it as 'smalltalk'. If the user says goodbye, thanks, or see you, classify it as 'farewell'. For greeting, smalltalk, and farewell intents, set isShoppingRelated to false.`);

  const analysis = await structuredLlm.invoke([prompt, ...state.messages]);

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
    if (finalContextData.budget === undefined) finalContextData.budget = oldContext.budget;
    if (finalContextData.occasion === undefined) finalContextData.occasion = oldContext.occasion;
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
