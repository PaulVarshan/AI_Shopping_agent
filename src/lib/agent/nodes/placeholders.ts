import { AIMessage } from "@langchain/core/messages";
import { ShoppingState } from "../state";

export async function mockTrackOrder(state: typeof ShoppingState.State) {
  console.log("Track Order Node", state);
  return { messages: [new AIMessage("Order tracking is not yet fully implemented. Please check back later.")] };
}

export async function mockDeliveryInfo(state: typeof ShoppingState.State) {
  console.log("Delivery Info Node", state);
  return { messages: [new AIMessage("Delivery info functionality is coming soon.")] };
}
