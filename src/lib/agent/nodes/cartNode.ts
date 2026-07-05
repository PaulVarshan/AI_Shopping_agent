import { ShoppingState, Cart, CartItem } from "../state";
import { CartService, CartAction } from "../services/cartService";

export async function cartNode(state: typeof ShoppingState.State) {
  console.log("Cart Node");

  let currentCart = state.cart || { items: [], subtotal: 0 };
  let currentVersion = state.cartVersion || 0;
  
  const summaries = [];
  const actionsToProcess = state.plannerActions?.filter((a: any) => 
    ["ADD_TO_CART", "REMOVE_FROM_CART", "UPDATE_QUANTITY", "CLEAR_CART"].includes(a.type)
  ) || [];

  for (const action of actionsToProcess) {
    if (action.error) {
      summaries.push({ type: "ERROR", message: action.error });
      continue;
    }

    const { cart, summary } = CartService.applyAction(currentCart, action);
    currentCart = cart;
    currentVersion += 1; // Increment version on every mutation

    let textSummary = "";
    if (action.type === "ADD_TO_CART") textSummary = `Added ${summary.added} item(s) to cart.`;
    if (action.type === "REMOVE_FROM_CART") textSummary = `Removed item(s) from cart.`;
    if (action.type === "UPDATE_QUANTITY") textSummary = `Updated item quantity.`;

    summaries.push({
      type: action.type,
      summaryText: textSummary,
      details: summary
    });
  }

  return {
    cart: currentCart,
    cartVersion: currentVersion,
    actionSummaries: summaries
  };
}
