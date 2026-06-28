import { ShoppingState } from "../state";
import { searchProducts as kaprukaSearchProducts } from "../../services/kaprukaService";

export async function searchProducts(state: typeof ShoppingState.State) {
  console.log("Search Node", state);
  const query = state.searchQuery || state.messages[state.messages.length - 1].content.toString().toLowerCase();

  // Execute search via the abstraction layer
  const results = await kaprukaSearchProducts(query, state.budget);

  return { searchResults: results };
}
