import { StateGraph } from "@langchain/langgraph";
import { ShoppingState } from "./state";
import { analyzeIntent } from "./nodes/analyzeIntent";
import { guardrailNode } from "./nodes/guardrailNode";
import { greetingNode } from "./nodes/greetingNode";
import { smalltalkNode } from "./nodes/smalltalkNode";
import { farewellNode } from "./nodes/farewellNode";
import { shoppingPlannerNode } from "./nodes/shoppingPlannerNode";
import { queryBuilderNode } from "./nodes/queryBuilderNode";
import { searchProducts } from "./nodes/searchProducts";
import { filterProductsNode } from "./nodes/filterProductsNode";
import { recommendationEngine } from "./nodes/recommendationEngine";
import { mockTrackOrder, mockDeliveryInfo } from "./nodes/placeholders";

// Conditional Router
function routeAfterIntent(state: typeof ShoppingState.State) {
  if (!state.isShoppingRelated) {
    if (state.intent?.type === "greeting") {
      return "greetingNode";
    }
    if (state.intent?.type === "smalltalk") {
      return "smalltalkNode";
    }
    if (state.intent?.type === "farewell") {
      return "farewellNode";
    }
    return "guardrailNode";
  }
  
  if (state.intent?.type === "search_products") {
    return "shoppingPlannerNode";
  }

  if (state.intent?.type === "track_order") {
    return "mockTrackOrder";
  }

  if (state.intent?.type === "delivery_info") {
    return "mockDeliveryInfo";
  }
  
  return "guardrailNode"; // Fallback
}

function routeAfterPlanner(state: typeof ShoppingState.State) {
  if (state.pendingClarification?.active) {
    return "__end__";
  }
  return "queryBuilderNode";
}

// Graph Construction
const workflow = new StateGraph(ShoppingState)
  .addNode("analyzeIntent", analyzeIntent)
  .addNode("guardrailNode", guardrailNode)
  .addNode("greetingNode", greetingNode)
  .addNode("smalltalkNode", smalltalkNode)
  .addNode("farewellNode", farewellNode)
  .addNode("shoppingPlannerNode", shoppingPlannerNode)
  .addNode("queryBuilderNode", queryBuilderNode)
  .addNode("searchProducts", searchProducts)
  .addNode("filterProductsNode", filterProductsNode)
  .addNode("recommendationEngine", recommendationEngine)
  .addNode("mockTrackOrder", mockTrackOrder)
  .addNode("mockDeliveryInfo", mockDeliveryInfo)
  
  // Define the flow
  .addEdge("__start__", "analyzeIntent")
  .addConditionalEdges("analyzeIntent", routeAfterIntent)
  .addConditionalEdges("shoppingPlannerNode", routeAfterPlanner)
  .addEdge("queryBuilderNode", "searchProducts")
  .addEdge("searchProducts", "filterProductsNode")
  .addEdge("filterProductsNode", "recommendationEngine")
  .addEdge("recommendationEngine", "__end__")
  .addEdge("guardrailNode", "__end__")
  .addEdge("greetingNode", "__end__")
  .addEdge("smalltalkNode", "__end__")
  .addEdge("farewellNode", "__end__")
  .addEdge("mockTrackOrder", "__end__")
  .addEdge("mockDeliveryInfo", "__end__");

export const app = workflow.compile();
