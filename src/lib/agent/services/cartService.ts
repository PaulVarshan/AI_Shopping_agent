import { Cart, CartItem } from "../state";

export type CartActionType = "ADD_TO_CART" | "REMOVE_FROM_CART" | "UPDATE_QUANTITY" | "CLEAR_CART";

export interface CartAction {
  type: CartActionType;
  product?: any;
  productId?: string;
  quantity?: number;
}

export interface CartSummary {
  added: number;
  removed: number;
  updated: number;
  subtotalChanged: boolean;
  message?: string;
}

export class CartService {
  /**
   * Deterministically applies an action to the cart and returns the updated cart and a summary.
   */
  static applyAction(currentCart: Cart, action: CartAction): { cart: Cart; summary: CartSummary } {
    // Clone the current cart to avoid mutating the original state directly
    const newCart: Cart = {
      items: [...(currentCart.items || [])],
      subtotal: currentCart.subtotal || 0,
    };

    const summary: CartSummary = {
      added: 0,
      removed: 0,
      updated: 0,
      subtotalChanged: false,
    };

    const oldSubtotal = newCart.subtotal;

    switch (action.type) {
      case "ADD_TO_CART": {
        if (!action.product) {
          summary.message = "Failed to add to cart: Product not provided.";
          break;
        }
        
        const productId = action.product.id || action.productId;
        const existingItemIndex = newCart.items.findIndex(item => item.product.id === productId);
        const quantityToAdd = action.quantity || 1;

        if (existingItemIndex >= 0) {
          newCart.items[existingItemIndex].quantity += quantityToAdd;
          summary.updated += 1;
        } else {
          newCart.items.push({
            product: action.product,
            quantity: quantityToAdd,
          });
          summary.added += quantityToAdd;
        }
        break;
      }

      case "REMOVE_FROM_CART": {
        const idToRemove = action.productId || (action.product && action.product.id);
        if (!idToRemove) {
          summary.message = "Failed to remove from cart: Product ID not provided.";
          break;
        }

        const initialLength = newCart.items.length;
        newCart.items = newCart.items.filter(item => item.product.id !== idToRemove);
        const removedCount = initialLength - newCart.items.length;
        
        if (removedCount > 0) {
          summary.removed += removedCount;
        } else {
          summary.message = "Item not found in cart.";
        }
        break;
      }

      case "UPDATE_QUANTITY": {
        const idToUpdate = action.productId || (action.product && action.product.id);
        if (!idToUpdate || action.quantity === undefined) {
          summary.message = "Failed to update quantity: Product ID or quantity not provided.";
          break;
        }

        const itemIndex = newCart.items.findIndex(item => item.product.id === idToUpdate);
        if (itemIndex >= 0) {
          if (action.quantity <= 0) {
            // Remove if quantity is 0 or less
            newCart.items.splice(itemIndex, 1);
            summary.removed += 1;
          } else {
            newCart.items[itemIndex].quantity = action.quantity;
            summary.updated += 1;
          }
        } else {
          summary.message = "Item not found in cart.";
        }
        break;
      }

      case "CLEAR_CART": {
        summary.removed = newCart.items.length;
        newCart.items = [];
        break;
      }
    }

    // Recalculate subtotal deterministically
    let newSubtotal = 0;
    for (const item of newCart.items) {
      let price = 0;
      if (typeof item.product.price === 'number') {
        price = item.product.price;
      } else if (item.product.price && typeof item.product.price.amount === 'number') {
        price = item.product.price.amount;
      } else if (typeof item.product.price === 'string') {
        const parsed = parseFloat(item.product.price.replace(/[^0-9.]/g, ''));
        if (!isNaN(parsed)) price = parsed;
      }
      newSubtotal += price * item.quantity;
    }

    newCart.subtotal = newSubtotal;
    
    if (newCart.subtotal !== oldSubtotal) {
      summary.subtotalChanged = true;
    }

    return { cart: newCart, summary };
  }
}
