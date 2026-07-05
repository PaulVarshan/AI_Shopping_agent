import { StateGraph } from "@langchain/langgraph";
import { ShoppingState } from "./state";
import { analyzeIntent } from "./nodes/analyzeIntent";
import { guardrailNode } from "./nodes/guardrailNode";
import { greetingNode } from "./nodes/greetingNode";
import { smalltalkNode } from "./nodes/smalltalkNode";
import { farewellNode } from "./nodes/farewellNode";
import { shoppingPlannerNode } from "./nodes/shoppingPlannerNode";
import { searchPlannerNode } from "./nodes/searchPlannerNode";
import { searchProducts } from "./nodes/searchProducts";
import { fastFilteringNode } from "./nodes/fastFilteringNode";
import { relevanceScoringNode } from "./nodes/relevanceScoringNode";
import { searchEvaluatorNode } from "./nodes/searchEvaluatorNode";
import { shoppingAdvisorNode } from "./nodes/shoppingAdvisorNode";
import { mockTrackOrder, mockDeliveryInfo } from "./nodes/placeholders";

// Conditional Router
function routeAfterIntent(state: typeof ShoppingState.State) {
  if (!state.isShoppingRelated) {
    if (state.intent?.type === "greeting") return "greetingNode";
    if (state.intent?.type === "smalltalk") return "smalltalkNode";
    if (state.intent?.type === "farewell") return "farewellNode";
    return "guardrailNode";
  }
  
  if (state.intent?.type === "search_products") return "shoppingPlannerNode";
  if (state.intent?.type === "track_order") return "mockTrackOrder";
  if (state.intent?.type === "delivery_info") return "mockDeliveryInfo";
  
  return "guardrailNode"; // Fallback
}

function routeAfterPlanner(state: typeof ShoppingState.State) {
  if (state.pendingClarification?.active) return "__end__";
  return "searchPlannerNode";
}

function routeAfterEvaluation(state: typeof ShoppingState.State) {
  const attempts = state.searchHistory?.attempts || [];
  const maxRounds = state.searchBudget?.maxSearchRounds || 3;
  const lastAttempt = attempts[attempts.length - 1];

  // Loop back if we haven't hit the max rounds AND the search failed or had poor coverage
  if (attempts.length < maxRounds && lastAttempt && lastAttempt.searchQuality?.failureReason) {
    return "searchPlannerNode";
  }
  
  return "shoppingAdvisorNode";
}

// Graph Construction
const workflow = new StateGraph(ShoppingState)
  .addNode("analyzeIntent", analyzeIntent)
  .addNode("guardrailNode", guardrailNode)
  .addNode("greetingNode", greetingNode)
  .addNode("smalltalkNode", smalltalkNode)
  .addNode("farewellNode", farewellNode)
  .addNode("shoppingPlannerNode", shoppingPlannerNode)
  .addNode("searchPlannerNode", searchPlannerNode)
  .addNode("searchProducts", searchProducts)
  .addNode("fastFilteringNode", fastFilteringNode)
  .addNode("relevanceScoringNode", relevanceScoringNode)
  .addNode("searchEvaluatorNode", searchEvaluatorNode)
  .addNode("shoppingAdvisorNode", shoppingAdvisorNode)
  .addNode("mockTrackOrder", mockTrackOrder)
  .addNode("mockDeliveryInfo", mockDeliveryInfo)
  
  // Define the flow
  .addEdge("__start__", "analyzeIntent")
  .addConditionalEdges("analyzeIntent", routeAfterIntent)
  .addConditionalEdges("shoppingPlannerNode", routeAfterPlanner)
  .addEdge("searchPlannerNode", "searchProducts")
  .addEdge("searchProducts", "fastFilteringNode")
  .addEdge("fastFilteringNode", "relevanceScoringNode")
  .addEdge("relevanceScoringNode", "searchEvaluatorNode")
  .addConditionalEdges("searchEvaluatorNode", routeAfterEvaluation)
  .addEdge("shoppingAdvisorNode", "__end__")
  
  // Terminal paths
  .addEdge("guardrailNode", "__end__")
  .addEdge("greetingNode", "__end__")
  .addEdge("smalltalkNode", "__end__")
  .addEdge("farewellNode", "__end__")
  .addEdge("mockTrackOrder", "__end__")
  .addEdge("mockDeliveryInfo", "__end__");

export const app = workflow.compile();
