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
    query: z.string().describe("The optimal search keywords extracted from the user's message and context. E.g., 'Need flowers for my wife' -> 'flowers'."),
  });

  const structuredLlm = model.withStructuredOutput(querySchema, {
    name: "build_search_query",
  });

  const prompt = new SystemMessage(`You are an expert search query builder.
Current Shopping Context:
${currentContextStr}

Based on the conversation history and the current shopping context, generate the best possible keywords for a product search engine.
The structured context is the primary source of truth (category, brand, etc.), while the message history fills in any nuances missing.
Combine these to form a solid search query string.
Remove filler words. Focus on the core items.
IMPORTANT: DO NOT include any price limits, budgets, or currency words in the query keywords.`);

  const analysis = await structuredLlm.invoke([prompt, ...state.messages]);

  console.log("Built Query:", analysis.query);

  return {
    shoppingContext: {
      contextAction: 'update',
      contextData: { keywords: analysis.query }
    }
  };
}
