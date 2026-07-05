import { ShoppingState } from "../state";

export async function checkoutNode(state: typeof ShoppingState.State) {
  console.log("Checkout Node");

  const session = state.shoppingSession || { stage: "DISCOVERY" };
  const delivery = session.delivery || {};
  const context = state.shoppingContext || {};
  
  // Apply any newly extracted delivery fields from the current context
  if (context.province) delivery.province = context.province;
  if (context.city) delivery.city = context.city;
  if (context.address) delivery.address = context.address;
  
  let nextPrompt = "";
  
  if (state.cart.items.length === 0) {
    return {
      finalResponse: { text: "Your cart is empty. Please add some items before checking out!" }
    };
  }

  // Missing Information Detector
  if (!delivery.province) {
    nextPrompt = "Great! Let's get this delivered. What province should we send it to?";
    session.stage = "DELIVERY";
  } else if (!delivery.city) {
    nextPrompt = `Got it. Which city in ${delivery.province} should we deliver to?`;
    session.stage = "DELIVERY";
  } else if (!delivery.address) {
    nextPrompt = "Almost there! Could you provide the exact delivery address?";
    session.stage = "DELIVERY";
  } else {
    // Everything is available!
    session.stage = "PAYMENT";
  }

  const result: any = {
    shoppingSession: { ...session, delivery }
  };

  if (nextPrompt) {
    result.finalResponse = { text: nextPrompt };
  }

  return result;
}
