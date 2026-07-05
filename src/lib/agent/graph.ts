import { StateGraph } from "@langchain/langgraph";
import { ShoppingState } from "./state";
import { analyzeIntent } from "./nodes/analyzeIntent";
import { guardrailNode } from "./nodes/guardrailNode";
import { greetingNode } from "./nodes/greetingNode";
import { smalltalkNode } from "./nodes/smalltalkNode";
import { farewellNode } from "./nodes/farewellNode";
import { shoppingPlannerNode } from "./nodes/shoppingPlannerNode";
import { productResolverNode } from "./nodes/productResolverNode";
import { searchPlannerNode } from "./nodes/searchPlannerNode";
import { searchProducts } from "./nodes/searchProducts";
import { fastFilteringNode } from "./nodes/fastFilteringNode";
import { relevanceScoringNode } from "./nodes/relevanceScoringNode";
import { searchEvaluatorNode } from "./nodes/searchEvaluatorNode";
import { shoppingAdvisorNode } from "./nodes/shoppingAdvisorNode";
import { cartNode } from "./nodes/cartNode";
import { checkoutNode } from "./nodes/checkoutNode";
import { paymentNode } from "./nodes/paymentNode";
import { recommendationNode } from "./nodes/recommendationNode";
import { responseGeneratorNode } from "./nodes/responseGeneratorNode";
import { mockTrackOrder, mockDeliveryInfo } from "./nodes/placeholders";

// Conditional Router
function routeAfterIntent(state: typeof ShoppingState.State) {
  if (!state.isShoppingRelated) {
    if (state.intent?.type === "greeting") return "greetingNode";
    if (state.intent?.type === "smalltalk") return "smalltalkNode";
    if (state.intent?.type === "farewell") return "farewellNode";
    return "guardrailNode";
  }
  
  if (state.intent?.type === "track_order") return "mockTrackOrder";
  if (state.intent?.type === "delivery_info") return "mockDeliveryInfo";
  
  // All shopping, cart, and checkout intents go to the planner
  return "shoppingPlannerNode";
}

function routeAfterPlanner(state: typeof ShoppingState.State) {
  return "productResolverNode";
}

function routeAfterResolver(state: typeof ShoppingState.State) {
  const actions = state.plannerActions || [];
  if (actions.some((a: any) => a.type === "SEARCH")) return "searchPlannerNode";
  return "cartNode";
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

function routeAfterSearch(state: typeof ShoppingState.State) {
  return "cartNode";
}

function routeAfterCart(state: typeof ShoppingState.State) {
  const actions = state.plannerActions || [];
  if (actions.some((a: any) => a.type === "CHECKOUT")) return "checkoutNode";
  if (actions.some((a: any) => a.type === "RECOMMEND")) return "recommendationNode";
  return "responseGeneratorNode";
}

function routeAfterCheckout(state: typeof ShoppingState.State) {
  if (state.shoppingSession?.stage === "PAYMENT") return "paymentNode";
  const actions = state.plannerActions || [];
  if (actions.some((a: any) => a.type === "RECOMMEND")) return "recommendationNode";
  return "responseGeneratorNode";
}

function routeAfterPayment(state: typeof ShoppingState.State) {
  const actions = state.plannerActions || [];
  if (actions.some((a: any) => a.type === "RECOMMEND")) return "recommendationNode";
  return "responseGeneratorNode";
}

// Graph Construction
const workflow = new StateGraph(ShoppingState)
  .addNode("analyzeIntent", analyzeIntent)
  .addNode("guardrailNode", guardrailNode)
  .addNode("greetingNode", greetingNode)
  .addNode("smalltalkNode", smalltalkNode)
  .addNode("farewellNode", farewellNode)
  .addNode("mockTrackOrder", mockTrackOrder)
  .addNode("mockDeliveryInfo", mockDeliveryInfo)
  
  // New pipeline
  .addNode("shoppingPlannerNode", shoppingPlannerNode)
  .addNode("productResolverNode", productResolverNode)
  .addNode("searchPlannerNode", searchPlannerNode)
  .addNode("searchProducts", searchProducts)
  .addNode("fastFilteringNode", fastFilteringNode)
  .addNode("relevanceScoringNode", relevanceScoringNode)
  .addNode("searchEvaluatorNode", searchEvaluatorNode)
  .addNode("shoppingAdvisorNode", shoppingAdvisorNode)
  .addNode("cartNode", cartNode)
  .addNode("checkoutNode", checkoutNode)
  .addNode("paymentNode", paymentNode)
  .addNode("recommendationNode", recommendationNode)
  .addNode("responseGeneratorNode", responseGeneratorNode)
  
  // Define the flow
  .addEdge("__start__", "analyzeIntent")
  .addConditionalEdges("analyzeIntent", routeAfterIntent)
  
  .addConditionalEdges("shoppingPlannerNode", routeAfterPlanner)
  .addConditionalEdges("productResolverNode", routeAfterResolver)
  
  // Search Loop
  .addEdge("searchPlannerNode", "searchProducts")
  .addEdge("searchProducts", "fastFilteringNode")
  .addEdge("fastFilteringNode", "relevanceScoringNode")
  .addEdge("relevanceScoringNode", "searchEvaluatorNode")
  .addConditionalEdges("searchEvaluatorNode", routeAfterEvaluation)
  .addConditionalEdges("shoppingAdvisorNode", routeAfterSearch)
  
  // Cart & Checkout Pipeline
  .addConditionalEdges("cartNode", routeAfterCart)
  .addConditionalEdges("checkoutNode", routeAfterCheckout)
  .addConditionalEdges("paymentNode", routeAfterPayment)
  
  // Final Response
  .addEdge("recommendationNode", "responseGeneratorNode")
  .addEdge("responseGeneratorNode", "__end__")
  
  // Terminal paths for non-shopping
  .addEdge("guardrailNode", "__end__")
  .addEdge("greetingNode", "__end__")
  .addEdge("smalltalkNode", "__end__")
  .addEdge("farewellNode", "__end__")
  .addEdge("mockTrackOrder", "__end__")
  .addEdge("mockDeliveryInfo", "__end__");

export const app = workflow.compile();
