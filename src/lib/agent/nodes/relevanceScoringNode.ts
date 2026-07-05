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
    evidence: p._searchEvidence ? p._searchEvidence.reason : "General Search"
  }));

  const scoringSchema = z.object({
    scores: z.array(z.object({
      id: z.string().describe("The product ID"),
      relevance: z.number().describe("Score 0-100: How relevant is this exact product to the search objective?"),
      suitability: z.number().describe("Score 0-100: How suitable is this for the user's constraints (e.g. occasion, gender)?"),
      confidence: z.number().describe("Score 0-100: Confidence in this evaluation based on the product title/description."),
    })).describe("Scores for every product provided in the list.")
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

Your job is to score EVERY product on a scale of 0 to 100.
1. Relevance (0-100): Does this product accurately match what we were looking for? (e.g., A "Football Boot" is 100 for football shoes, but a "Football keychain" is 20 if we wanted shoes).
2. Suitability (0-100): Does it match the constraints? (e.g. if constraint is gender: female, a "Men's Wallet" gets 0).
3. Confidence (0-100): How confident are you that this is a real, physical product and not a promotional placeholder or wildly mispriced item?

Return the scores for ALL products.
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
