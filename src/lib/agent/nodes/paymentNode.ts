import { ShoppingState } from "../state";
import crypto from "crypto";

export async function paymentNode(state: typeof ShoppingState.State) {
  console.log("Payment Node");

  const session = state.shoppingSession || { stage: "PAYMENT" };
  
  if (session.stage !== "PAYMENT") {
    // Should only be called when stage is PAYMENT, but just in case
    return {};
  }

  // Generate a mock payment link
  const orderId = crypto.randomBytes(4).toString("hex").toUpperCase();
  const paymentLink = `https://kapruka.com/checkout/pay?order=${orderId}&amt=${state.cart.subtotal}`;
  
  session.paymentLink = paymentLink;
  session.stage = "CONFIRMATION";

  const message = `Excellent! Your delivery to ${session.delivery?.city}, ${session.delivery?.province} is set up.
  
To complete your order for **Rs. ${state.cart.subtotal.toLocaleString()}**, please use the following payment link:
[Pay for Order #${orderId}](${paymentLink})

Once you've paid, let me know and I'll confirm your order!`;

  return {
    shoppingSession: session,
    finalResponse: {
      text: message,
      quickReplies: ["I have paid", "Cancel order"]
    }
  };
}
