import { SystemMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { ShoppingState } from "../state";

const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0,
});

export async function recommendationEngine(state: typeof ShoppingState.State) {
  console.log("Recommendation Node", state);
  const resultsStr = JSON.stringify(state.searchResults, null, 2);
  const currentContextStr = state.shoppingContext ? JSON.stringify(state.shoppingContext, null, 2) : "None";
  
  let productInstruction = "The frontend application will automatically display rich UI product cards below your text message.";
  if (state.searchResults.length === 0) {
    productInstruction = "CRITICAL: NO PRODUCTS WERE FOUND matching the criteria. You MUST politely inform the user that you couldn't find any products (e.g. because the budget is too low or items are out of stock), and encourage them to adjust their filters.";
  } else if (state.shoppingContext?.keywords && Array.isArray(state.shoppingContext.keywords) && state.shoppingContext.keywords.length > 1) {
    productInstruction += `\n\nCRITICAL CONVERSATIONAL INSTRUCTION:\nThe user asked for a broad concept. We broke the search down into these specific items: ${state.shoppingContext.keywords.join(', ')}. YOU MUST explicitly mention these item categories in your conversational response (e.g., "Ah, for a business meeting you'll need some formal shirts, trousers, and belts. I found these options for you:"). Do NOT list individual product titles or prices, just the broad categories.`;
  }

  const prompt = new SystemMessage(`You are an expert shopping assistant for Kapruka (a Sri Lankan e-commerce site).
The user is looking for products.

Detected Language: ${state.language}
Current Shopping Context:
${currentContextStr}

Here are the products found in our database that match their criteria:
${resultsStr}

Your task is to provide a very brief 1-2 sentence conversational response acknowledging their request and preferences.
For example: "Here are some great chocolate options for you!" or "I found these top-rated gifts that match your budget."

CRITICAL UI INSTRUCTION:
DO NOT list the products, do not explain them, and DO NOT include any images, markdown links, or prices in your text response. 
${productInstruction}
Keep your text EXTREMELY brief.

Important: Reply entirely in the user's detected language (${state.language}). 
If the language is Singlish, use Singlish. If Sinhala, use Sinhala characters.`);

  const response = await model.invoke([
    prompt,
    ...state.messages
  ]);

  return { messages: [response] };
}
