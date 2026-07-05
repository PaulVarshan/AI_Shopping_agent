import { SystemMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import { ShoppingState } from "../state";

const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0,
});

export async function relevanceScoringNode(state: typeof ShoppingState.State) {
  console.log("Relevance Scoring Node");
  
  if (!state.searchResults || state.searchResults.length === 0) {
    return { searchResults: [] };
  }

  // Create a simplified representation of the products to save tokens
  const simplifiedProducts = state.searchResults.map((p) => ({
    id: p.id,
    title: p.title || p.name || "",
    price: p.price || "",
    category: p.category || "",
    expectedCategory: p._searchEvidence ? p._searchEvidence.expectedCategory : "General",
    queryThatFoundIt: p._searchEvidence ? p._searchEvidence.query : ""
  }));

  const scoringSchema = z.object({
    scores: z.array(z.object({
      id: z.string().describe("The product ID"),
      relevance: z.number().describe("Score 0-100: How relevant is this exact product to the overall search objective?"),
      suitability: z.number().describe("Score 0-100: How suitable is this for the user's constraints?"),
      confidence: z.number().describe("Score 0-100: Confidence in this evaluation."),
      displayCategory: z.string().describe("Categorize this product based on what it ACTUALLY is (e.g. 'Football' if it's a ball, 'Shoes' if it's a shoe). Do not blindly use the queryThatFoundIt if the product is something else.")
    })).describe("Scores and categories for every product provided in the list.")
  });

  const structuredLlm = model.withStructuredOutput(scoringSchema, {
    name: "score_product_relevance",
  });

  const prompt = new SystemMessage(`You are an expert product evaluator for a Sri Lankan e-commerce assistant.
Below is the search objective and constraints:
Objective: ${state.searchPlan?.objective || "None"}
Constraints: ${JSON.stringify(state.searchPlan?.constraints || {})}

And here is a list of products retrieved from the search API:
${JSON.stringify(simplifiedProducts, null, 2)}

Your job is to score EVERY product on a scale of 0 to 100, and assign it a correct Display Category.
1. Relevance (0-100): Does this product accurately match what we were looking for conceptually? Be STRICT. If the user asked for "chocolates", they want chocolate bars or boxes. A "chocolate bouquet" or a "chocolate cake" is a DIFFERENT concept and should score BELOW 70 for Relevance.
2. Suitability (0-100): Does it match the constraints (e.g. budget)?
3. Confidence (0-100): How confident are you that this is a real, physical product?
4. Display Category: Group similar items into BROAD, logical categories (e.g., 'Chocolates', 'Cakes', 'Watches'). NEVER create a hyper-specific category that would only contain 1 item if it can belong to a broader group. Do NOT just copy the search query if it's too narrow.
`);

  try {
    const analysis = await structuredLlm.invoke([prompt]);
    
    if (analysis && Array.isArray(analysis.scores)) {
      // Ensure all IDs are strings for reliable Map lookup
      const scoreMap = new Map(analysis.scores.map(s => [String(s.id), s]));
      
      const highlyRelevantProducts = state.searchResults
        .map(p => ({ ...p, _scores: scoreMap.get(String(p.id)) }))
        .filter(p => {
          if (!p._scores) return false;
          // Keep if relevance >= 70 AND suitability >= 70
          return p._scores.relevance >= 70 && p._scores.suitability >= 70;
        });

      console.log(`Scoring kept ${highlyRelevantProducts.length} of ${state.searchResults.length} products.`);
      return { searchResults: highlyRelevantProducts };
    }
  } catch (error) {
    console.error("Relevance scoring failed, returning raw results:", error);
  }

  // Fallback if LLM fails
  return { searchResults: state.searchResults };
}
