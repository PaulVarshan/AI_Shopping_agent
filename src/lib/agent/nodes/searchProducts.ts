import { ShoppingState } from "../state";
import { searchProducts as kaprukaSearchProducts } from "../../services/kaprukaService";

export async function searchProducts(state: typeof ShoppingState.State) {
  console.log("Search Node", state);
  
  const keywords = state.shoppingContext?.keywords;
  let queries: string[] = [];
  
  if (Array.isArray(keywords) && keywords.length > 0) {
    queries = keywords.slice(0, 4); // Max 4 queries to prevent rate limits
  } else if (typeof keywords === 'string' && keywords.trim() !== '') {
    queries = [keywords];
  } else {
    queries = [
      state.shoppingContext?.category 
      || state.messages[state.messages.length - 1].content.toString().toLowerCase()
    ];
  }

  const budget = state.shoppingContext?.budget || null;

  // Execute searches in parallel
  const searchPromises = queries.map(q => kaprukaSearchProducts(q, budget));
  const resultsArrays = await Promise.all(searchPromises);
  
  // Flatten and deduplicate by ID
  const allResults = resultsArrays.flat();
  const uniqueResultsMap = new Map();
  allResults.forEach(item => {
    if (item && item.id) {
      uniqueResultsMap.set(item.id, item);
    }
  });

  return { searchResults: Array.from(uniqueResultsMap.values()) };
}
