import { SystemMessage, AIMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import { ShoppingState } from "../state";

const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0.2,
});

export async function shoppingPlannerNode(state: typeof ShoppingState.State) {
  console.log("Shopping Planner Node. Context:", state.shoppingContext);

  const actionSchema = z.object({
    actions: z.array(z.object({
      type: z.enum([
        "SEARCH",
        "RECOMMEND",
        "ADD_TO_CART",
        "REMOVE_FROM_CART",
        "UPDATE_QUANTITY",
        "CHECKOUT",
        "CLARIFY",
        "SMALL_TALK"
      ]),
      reason: z.string().describe("Why this action was chosen."),
      
      // For ADD_TO_CART / REMOVE_FROM_CART / UPDATE_QUANTITY
      productReference: z.string().nullish().describe("Conversational reference to the product (e.g. 'the expensive one', 'first watch', '1234'). ProductResolver will handle this."),
      quantity: z.number().nullish().describe("Quantity if updating or adding"),
      
      // For SEARCH
      searchMode: z.string().nullish().describe("Dynamic mode, e.g. 'specific_product', 'occasion', 'bundle', 'broad_interest'."),
      expectedCategories: z.array(z.string()).nullish().describe("List of product categories expected"),
      
      // For CLARIFY / SMALL_TALK
      messageToUser: z.string().nullish().describe("The message to send if CLARIFY or SMALL_TALK")
    })).min(1).describe("The ordered list of actions to execute to satisfy the user's request.")
  });

  const structuredLlm = model.withStructuredOutput(actionSchema, {
    name: "shopping_planner",
    method: "functionCalling"
  });

  const prompt = new SystemMessage(`You are the 'brain' and Shopping Planner for a Sri Lankan AI shopping assistant.
Your job is to read the conversation and the user's latest input, and decide on the exact sequence of structured actions to take.

Available Action Types:
- SEARCH: If the user wants to find products.
- RECOMMEND: If the user needs suggestions, cross-sells, or alternatives based on what they have in their cart or context.
- ADD_TO_CART: If the user explicitly asks to add something. Provide the 'productReference' (e.g. "the red shirt", "the second one") and optionally 'quantity'.
- REMOVE_FROM_CART: If the user asks to remove something from their cart. Provide 'productReference'.
- UPDATE_QUANTITY: If the user asks to change the quantity of an item in the cart. Provide 'productReference' and 'quantity'.
- CHECKOUT: If the user wants to buy the items in their cart, checkout, or asks for delivery/payment.
- CLARIFY: If you are completely stuck and need critical missing info (e.g. "I want a party outfit" - need gender/budget). Provide 'messageToUser'.
- SMALL_TALK: For greetings, thanks, or general non-shopping chat. Provide 'messageToUser'.

Rules:
1. You can output MULTIPLE actions. For example, if the user says "Remove the watch and suggest chocolates instead", output REMOVE_FROM_CART and then RECOMMEND (or SEARCH).
2. Do not do business logic. Just output the intents and references. The downstream deterministic services will handle it.
3. If they say "Add this", use "this" as the productReference. The ProductResolver node will figure out exactly which item they mean based on recent context.
4. For Checkout, just output CHECKOUT. The Checkout Node handles the missing delivery info dynamically.

Current Shopping Session:
${JSON.stringify(state.shoppingSession || {})}

Current Cart:
${JSON.stringify(state.cart || {})}

Recent Context:
${JSON.stringify(state.shoppingContext || {})}
`);

  const plan = await structuredLlm.invoke([prompt, ...state.messages]);
  
  const searchAction = plan.actions.find((a: any) => a.type === "SEARCH");
  let searchPlan = undefined;
  
  if (searchAction) {
    searchPlan = {
      objective: searchAction.reason || "Find products",
      searchMode: searchAction.searchMode || "specific_product",
      shoppingStyle: "assistant",
      goalConfidence: 1,
      expectedCategories: searchAction.expectedCategories || [],
      constraints: state.shoppingContext || {},
    };
  }

  const result: any = {
    plannerActions: plan.actions
  };
  
  if (searchPlan) {
    result.searchPlan = searchPlan;
  } else {
    // Check for direct chat actions like CLARIFY or SMALL_TALK
    const directAction = plan.actions.find((a: any) => ["CLARIFY", "SMALL_TALK"].includes(a.type));
    if (directAction && directAction.messageToUser) {
      result.finalResponse = { text: directAction.messageToUser };
      // Also add it to action summaries just in case
      result.actionSummaries = [{ type: directAction.type, text: directAction.messageToUser }];
    }
  }
  
  return result;
}
