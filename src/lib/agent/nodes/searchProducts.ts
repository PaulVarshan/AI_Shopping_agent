import { ShoppingState } from "../state";
import { searchProducts as kaprukaSearchProducts } from "../../services/kaprukaService";

export async function searchProducts(state: typeof ShoppingState.State) {
  console.log("Search Node", state);
  const lastMessage = state.messages[state.messages.length - 1].content.toString().toLowerCase();
  
  // Note: Here is where the "Query Builder" logic would eventually go.
  // For now, we are passing the raw user message directly as the search query.
  // This will likely need refinement once we see how Kapruka's MCP responds to raw user queries.
  let query = lastMessage;

  // Execute search via the abstraction layer
  const results = await kaprukaSearchProducts(query, state.budget);

  return { searchResults: results };
}
