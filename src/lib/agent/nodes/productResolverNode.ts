import { SystemMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import { ShoppingState } from "../state";

const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0,
});

export async function productResolverNode(state: typeof ShoppingState.State) {
  console.log("Product Resolver Node", state.plannerActions);

  // We only need to resolve actions that have a productReference but no resolved product object yet.
  const resolvedActions = [];

  for (const action of state.plannerActions || []) {
    if (
      ["ADD_TO_CART", "REMOVE_FROM_CART", "UPDATE_QUANTITY"].includes(action.type) &&
      action.productReference
    ) {
      // If we already have the product (e.g. from UI click), skip resolution
      if (action.product) {
        resolvedActions.push(action);
        continue;
      }

      // We need to resolve productReference against the productContext
      const resolverSchema = z.object({
        resolvedProductId: z.string().nullish().describe("The exact ID of the product the user is referring to, if found."),
        reasoning: z.string().describe("Explanation of how the reference was mapped to the product ID."),
        notFound: z.boolean().describe("True if you cannot confidently determine which product the user means.")
      });

      const structuredLlm = model.withStructuredOutput(resolverSchema, {
        name: "product_resolver",
        method: "functionCalling"
      });

      const allProducts = [
        ...(state.productContext?.results || []),
        ...(state.productContext?.highlighted || []),
        ...(state.productContext?.selected || []),
        ...(state.productContext?.recommended || []),
        ...(state.cart?.items.map((i: any) => i.product) || [])
      ];
      
      // Deduplicate products
      const uniqueProductsMap = new Map();
      allProducts.forEach(p => {
        if (p && p.id && !uniqueProductsMap.has(p.id)) {
          uniqueProductsMap.set(p.id, {
            id: p.id,
            name: p.name,
            price: p.price?.amount || p.price
          });
        }
      });
      const availableProducts = Array.from(uniqueProductsMap.values());

      const prompt = new SystemMessage(`You are a Product Resolver component.
Your job is to look at a conversational reference and map it to exactly one product ID from the available context.

Conversational Reference: "${action.productReference}"

Available Products in Context:
${JSON.stringify(availableProducts, null, 2)}

Rules:
1. If the reference is "this" or "that", it usually means the most recently highlighted/selected product.
2. If it says "the second one", look at the order of the results.
3. If it says "the expensive one", look at the prices.
4. If you absolutely cannot figure it out, set notFound to true.
`);

      const resolution = await structuredLlm.invoke([prompt, ...state.messages]);

      if (resolution.resolvedProductId && !resolution.notFound) {
        // Find the full product object to attach to the action
        const fullProduct = allProducts.find(p => p.id === resolution.resolvedProductId);
        if (fullProduct) {
          resolvedActions.push({
            ...action,
            product: fullProduct,
            productId: resolution.resolvedProductId
          });
        } else {
          // Fallback if ID was hallucinated
          resolvedActions.push({
            ...action,
            error: `Could not find product matching: ${action.productReference}`
          });
        }
      } else {
        resolvedActions.push({
          ...action,
          error: `Could not figure out which product you meant by: ${action.productReference}`
        });
      }
    } else {
      // Actions that don't need resolution pass through
      resolvedActions.push(action);
    }
  }

  return {
    plannerActions: resolvedActions
  };
}
