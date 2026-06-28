import { ShoppingState } from "../state";
import { searchProducts as kaprukaSearchProducts } from "../../services/kaprukaService";

export async function searchProducts(state: typeof ShoppingState.State) {
  console.log("Search Node", state);
  
  const query = state.shoppingContext?.keywords 
    || state.shoppingContext?.category 
    || state.messages[state.messages.length - 1].content.toString().toLowerCase();

  const budget = state.shoppingContext?.budget || null;

  // Execute search via the abstraction layer
  const results = await kaprukaSearchProducts(query, budget);

  return { searchResults: results };
}
