import { SystemMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import { ShoppingState } from "../state";

const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0,
});

export async function filterProductsNode(state: typeof ShoppingState.State) {
  console.log("Filter Products Node", state);
  
  if (!state.searchResults || state.searchResults.length === 0) {
    return { searchResults: [] };
  }

  // Create a simplified representation of the products to save tokens
  const simplifiedProducts = state.searchResults.map((p, index) => ({
    index,
    title: p.title || p.name || "",
    price: p.price || "",
    category: p.category || "",
  }));

  const currentContextStr = state.shoppingContext ? JSON.stringify(state.shoppingContext, null, 2) : "None";

  const filterSchema = z.object({
    validIndices: z.array(z.number()).describe("Array of indices (0-based) from the provided product list that are valid and match the user's intent. Exclude completely irrelevant products and adult items unless explicitly searched for.")
  });

  const structuredLlm = model.withStructuredOutput(filterSchema, {
    name: "filter_products",
    method: "functionCalling",
  });

  const prompt = new SystemMessage(`You are a product moderation and relevance filter for a Sri Lankan e-commerce assistant.
Below is the user's current shopping context:
${currentContextStr}

And here is a list of products retrieved from the search API:
${JSON.stringify(simplifiedProducts, null, 2)}

Your job is to return the indices of the products that are SAFE and RELEVANT to the user's context.
Rules:
1. Irrelevant Products: If a product completely misses the user's category/intent (e.g. they asked for chocolate, but a perfume showed up), exclude it.
2. Adult Products: Filter out ANY adult products, intimate items, or inappropriately suggestive items UNLESS the user explicitly requested them in their context (e.g., if category/keywords mention adult items, lingerie, etc., then allow it).
3. If a product is relevant and safe, include its index.

Return a JSON object containing an array of 'validIndices'.`);

  try {
    const analysis = await structuredLlm.invoke([prompt]);
    
    if (analysis && Array.isArray(analysis.validIndices)) {
      const filteredProducts = state.searchResults.filter((_, idx) => analysis.validIndices.includes(idx));
      console.log(`Filtered ${state.searchResults.length} down to ${filteredProducts.length}`);
      return { searchResults: filteredProducts };
    }
  } catch (error) {
    console.error("Filter node error, skipping filter:", error);
  }

  // If the LLM fails or doesn't return the expected format, safely return the original results
  return { searchResults: state.searchResults };
}
