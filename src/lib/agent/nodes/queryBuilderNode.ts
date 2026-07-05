import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import { ShoppingState } from "../state";

const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0,
});

export async function queryBuilderNode(state: typeof ShoppingState.State) {
  console.log("Query Builder Node", state);
  const currentContextStr = state.shoppingContext ? JSON.stringify(state.shoppingContext) : "None";

  const querySchema = z.object({
    queries: z.array(z.string()).max(6).describe("An array of optimal search keywords. If the request is broad, use Query Expansion to generate up to 6 specific, concrete product queries. Otherwise, provide a single-item array."),
  });

  const structuredLlm = model.withStructuredOutput(querySchema, {
    name: "build_search_query",
  });

  const prompt = new SystemMessage(`You are an expert search query builder.
Current Shopping Context:
${currentContextStr}

Based on the conversation history and the current shopping context, generate the best possible keywords for a product search engine.
CRITICAL INSTRUCTION - QUERY EXPANSION:
If the user's request is broad, abstract, or a general category (like "sports", "cooking", "gaming", "fitness", "gifts"), you MUST automatically expand it into multiple concrete, searchable product categories.
For example:
- "sports" -> ["football", "cricket", "badminton", "basketball", "sports shoes", "fitness accessories"]
- "cooking" -> ["cookware", "kitchen utensils", "apron", "spice rack"]
- "gaming" -> ["gaming mouse", "gaming headset", "gaming keyboard", "controller"]

Do not search for the broad term itself (e.g., avoid searching just "sports"). Decompose it into specific items.
CRITICAL: DO NOT generate more than 6 queries total.
Remove filler words. Focus on the core items.
IMPORTANT: DO NOT include any price limits, budgets, or currency words in the query keywords.
IMPORTANT: If the user asks for "more products", "different products", or "other options", you MUST generate DIFFERENT, ALTERNATIVE search keywords than what was previously used. Do NOT repeat the exact same keywords. Think of new synonyms, related items, or other categories that fit their original intent.`);

  const analysis = await structuredLlm.invoke([prompt, ...state.messages]);

  console.log("Built Queries:", analysis.queries);

  return {
    shoppingContext: {
      contextAction: 'update',
      contextData: { keywords: analysis.queries }
    }
  };
}
