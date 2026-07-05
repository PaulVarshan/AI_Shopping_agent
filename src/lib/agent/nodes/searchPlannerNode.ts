import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import { ShoppingState } from "../state";

const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0.1,
});

export async function searchPlannerNode(state: typeof ShoppingState.State) {
  console.log("Search Planner Node", state.searchPlan);
  
  if (!state.searchPlan) {
    return {};
  }

  const querySchema = z.object({
    queries: z.array(z.object({
      query: z.string().describe("The exact keyword to send to the search API. Keep it simple and focused (e.g. 'oxford shirt' not 'blue oxford shirt for men')."),
      intent: z.string().describe("e.g. 'primary', 'fallback', 'gap_fill'."),
      expectedCategory: z.string().describe("Which category from expectedCategories this fulfills, or 'general' if none."),
      reason: z.string().describe("Search Evidence: Why are you making this query? (e.g. 'Missing formal footwear', 'Primary search for user request').")
    })).max(6).describe("Array of queries to execute. Max 6.")
  });

  const structuredLlm = model.withStructuredOutput(querySchema, {
    name: "plan_search_queries",
  });

  const isRetry = state.searchHistory?.attempts && state.searchHistory.attempts.length > 0;
  let retryContext = "";
  if (isRetry) {
    const lastAttempt = state.searchHistory.attempts[state.searchHistory.attempts.length - 1];
    retryContext = `
THIS IS A RETRY/GAP-FILL ITERATION.
Previous Searches: ${JSON.stringify(lastAttempt.queries.map(q => q.query))}
Previous Quality: Coverage=${lastAttempt.searchQuality.coverage}, Failure Reason: ${lastAttempt.searchQuality.failureReason || 'None'}
You MUST generate DIFFERENT queries than before. Focus on the failure reason or missing categories.
`;
  }

  const prompt = new SystemMessage(`You are the Search Planner for an AI Shopping Assistant.
Your job is to answer: "How do I find these products?"

Current Search Plan:
Objective: ${state.searchPlan.objective}
Mode: ${state.searchPlan.searchMode}
Expected Categories: ${JSON.stringify(state.searchPlan.expectedCategories || [])}
Constraints: ${JSON.stringify(state.searchPlan.constraints || {})}

Previously Searched Queries (DO NOT REPEAT THESE):
${JSON.stringify(state.searchHistory?.searchedQueries || [])}
${retryContext}

CRITICAL INSTRUCTIONS:
1. If the mode is 'broad_interest' or 'bundle' and expected categories are provided, generate a query for EACH expected category.
2. If the user request is abstract (e.g. "sports"), decompose it into specific, concrete items (e.g. "football", "gym bag", "sports shoes").
3. DO NOT include prices, budgets, or currency words in the search keywords.
4. Keep the 'query' strings very simple for the e-commerce API (e.g., "dress shirt" instead of "formal dress shirt under 20000").
5. Output robust Search Evidence (intent, expectedCategory, and reason) for each query so the system knows exactly why it's being executed.
6. Group similar items under a single clean 'expectedCategory'. For example, if the user asks for 'chocolates', use 'Chocolates' as the expectedCategory, and do NOT generate multiple overlapping queries like 'chocolate' and 'chocolates'. Generate only one high quality query per distinct concept.
`);

  const analysis = await structuredLlm.invoke([prompt, ...state.messages]);
  
  console.log("Planned Queries:", analysis.queries);
  
  return {
    shoppingContext: {
      contextAction: 'update',
      contextData: { 
        keywords: analysis.queries.map((q: any) => q.query), // Legacy
        richQueries: analysis.queries 
      }
    }
  };
}
