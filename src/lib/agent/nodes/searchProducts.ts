import { ShoppingState } from "../state";
import { searchProducts as kaprukaSearchProducts } from "../../services/kaprukaService";

export async function searchProducts(state: typeof ShoppingState.State) {
  console.log("Search Executor Node");
  
  const richQueries = state.shoppingContext?.richQueries || [];
  const maxCalls = state.searchBudget?.maxMcpCalls || 12;

  const queriesToRun = richQueries.slice(0, maxCalls);
  const budget = state.searchPlan?.constraints?.budget || null;

  // Execute searches in parallel
  const searchPromises = queriesToRun.map(async (qObj: any) => {
    const results = await kaprukaSearchProducts(qObj.query, budget);
    return results.map((item: any) => ({ 
      ...item, 
      _searchEvidence: qObj 
    }));
  });
  
  const resultsArrays = await Promise.all(searchPromises);
  const allResults = resultsArrays.flat();

  // We are the Executor. We do NOT filter here. We pass raw results to Fast Filtering.
  return { 
    searchResults: allResults 
  };
}
