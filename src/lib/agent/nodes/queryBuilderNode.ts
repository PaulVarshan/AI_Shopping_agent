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
    queries: z.array(z.string()).max(4).describe("An array of optimal search keywords. Break down complex concepts into a MAXIMUM of 4 specific items (e.g., ['formal shirt', 'trouser', 'tie']). Otherwise, provide a single-item array."),
  });

  const structuredLlm = model.withStructuredOutput(querySchema, {
    name: "build_search_query",
  });

  const prompt = new SystemMessage(`You are an expert search query builder.
Current Shopping Context:
${currentContextStr}

Based on the conversation history and the current shopping context, generate the best possible keywords for a product search engine.
If the user asks for a broad or composite concept (like "outfit", "gift basket", "party supplies"), break it down into an array of specific, individual search queries.
For example, "outfits for a business meeting" -> ["formal shirt", "trouser", "tie", "leather belt"].
CRITICAL: DO NOT generate more than 4 queries total.
Remove filler words. Focus on the core items.
IMPORTANT: DO NOT include any price limits, budgets, or currency words in the query keywords.`);

  const analysis = await structuredLlm.invoke([prompt, ...state.messages]);

  console.log("Built Queries:", analysis.queries);

  return {
    shoppingContext: {
      contextAction: 'update',
      contextData: { keywords: analysis.queries }
    }
  };
}
