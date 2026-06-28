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
  const lastMessage = state.messages[state.messages.length - 1].content.toString();

  const intentSchema = z.object({
    isShoppingRelated: z.boolean().describe("Whether the user's message is related to shopping, finding products, orders, or delivery."),
    intent: z.object({
      type: z.enum(["search_products", "track_order", "delivery_info", "general_chat", "greeting", "farewell", "smalltalk"]).describe("The specific intent type."),
      confidence: z.number().describe("Confidence score of the intent classification (0-1)."),
    }),
    language: z.enum(["english", "sinhala", "singlish"]).describe("The language of the user's message."),
    budget: z.number().nullable().describe("The extracted budget in LKR if mentioned. Null if not mentioned."),
  });

  const structuredLlm = model.withStructuredOutput(intentSchema, {
    name: "analyze_intent",
  });

  const analysis = await structuredLlm.invoke([
    new SystemMessage("You are an intent analyzer for an AI shopping assistant in Sri Lanka. Analyze the user's latest message. Be lenient with phrasing: even if the user speaks playfully, archaically, or indirectly (e.g. 'i have come inneed of chocolates', 'I crave sweets', 'looking for some gifts'), classify it as a product search and mark isShoppingRelated as true. If the user is just saying hello or greeting you, classify the intent as 'greeting'. If the user asks 'How are you?', 'What's up?', or similar small talk, classify it as 'smalltalk'. If the user says goodbye, thanks, or see you, classify it as 'farewell'. For greeting, smalltalk, and farewell intents, set isShoppingRelated to false."),
    new HumanMessage(lastMessage)
  ]);

  return {
    isShoppingRelated: analysis.isShoppingRelated,
    intent: analysis.intent,
    language: analysis.language,
    budget: analysis.budget,
  };
}
