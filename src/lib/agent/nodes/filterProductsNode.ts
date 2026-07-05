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

  let validProducts = state.searchResults;

  // Manual pre-filtering based on exact budget constraints
  if (state.shoppingContext?.budget || state.shoppingContext?.minPrice) {
    validProducts = validProducts.filter(p => {
      // kapruka price format might be "Rs. 1,500" or a number
      let priceVal = typeof p.price === 'number' ? p.price : parseFloat((p.price || "0").toString().replace(/[^\\d.]/g, ''));
      if (isNaN(priceVal) || priceVal === 0) return true; // keep if price unknown
      
      let keep = true;
      if (state.shoppingContext?.budget && priceVal > state.shoppingContext.budget) keep = false;
      if (state.shoppingContext?.minPrice && priceVal < state.shoppingContext.minPrice) keep = false;
      return keep;
    });
  }

  if (validProducts.length === 0) {
    return { searchResults: [] };
  }

  // Create a simplified representation of the products to save tokens
  const simplifiedProducts = validProducts.map((p, index) => ({
    index,
    title: p.title || p.name || "",
    price: p.price || "",
    summary: (p.summary || p.description || "").substring(0, 150),
    category: p.category || "",
  }));

  const currentContextStr = state.shoppingContext ? JSON.stringify(state.shoppingContext, null, 2) : "None";

  const filterSchema = z.object({
    validIndices: z.array(z.number()).describe("Array of indices (0-based) from the provided product list that are valid and match the user's intent. Exclude completely irrelevant products, placeholders, and adult items unless explicitly searched for.")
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

Your job is to return the indices of the products that are SAFE, RELEVANT, and ACTUAL PHYSICAL PRODUCTS.
Rules:
1. Irrelevant Products: If a product completely misses the user's category/intent, exclude it.
2. Adult Products: Filter out ANY adult/intimate products UNLESS explicitly requested.
3. Placeholders & Brands: Filter out items that are NOT actual physical products you can buy (e.g., brand landing pages, category banners, promotional placeholders, or items with suspiciously low prices for what they claim to be, like "Tie Premium Clothing" for 140 LKR).
4. If a product is relevant, safe, and a real physical item, include its index.

Return a JSON object containing an array of 'validIndices'.`);

  try {
    const analysis = await structuredLlm.invoke([prompt]);
    
    if (analysis && Array.isArray(analysis.validIndices)) {
      const filteredProducts = validProducts.filter((_, idx) => analysis.validIndices.includes(idx));
      console.log(`Filtered ${state.searchResults.length} down to ${filteredProducts.length}`);
      return { searchResults: filteredProducts };
    }
  } catch (error) {
    console.error("Filter node error, skipping filter:", error);
  }

  // If the LLM fails or doesn't return the expected format, safely return the pre-filtered results
  return { searchResults: validProducts };
}
