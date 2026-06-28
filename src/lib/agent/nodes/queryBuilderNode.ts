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
  const lastMessage = state.messages[state.messages.length - 1].content.toString();

  const querySchema = z.object({
    query: z.string().describe("The optimal search keywords extracted from the user's message. E.g., 'Need flowers for my wife' -> 'flowers'. 'Need something romantic' -> 'flowers' or 'gift hamper'. 'Need a laptop for programming' -> 'laptop'."),
  });

  const structuredLlm = model.withStructuredOutput(querySchema, {
    name: "build_search_query",
  });

  const analysis = await structuredLlm.invoke([
    new SystemMessage("You are an expert search query builder. Convert the user's natural language request into the best possible keywords for a product search engine. Remove filler words. Focus on the core item they actually want to buy. IMPORTANT: DO NOT include any price limits, budgets, or currency words (e.g. 'under 4000', 'rps', 'rs', 'lkr') in the query keywords. For example, 'for under 4000rps chocolate' -> 'chocolate'."),
    new HumanMessage(lastMessage)
  ]);

  console.log("Built Query:", analysis.query);

  return {
    searchQuery: analysis.query,
  };
}
