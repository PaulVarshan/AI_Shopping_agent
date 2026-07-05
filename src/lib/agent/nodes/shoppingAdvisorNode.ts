import { SystemMessage, AIMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { ShoppingState } from "../state";

const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0.3,
});

export async function shoppingAdvisorNode(state: typeof ShoppingState.State) {
  console.log("Shopping Advisor Node");
  
  const results = state.searchResults || [];
  const hasProducts = results.length > 0;
  
  // Track newly shown products in state
  const newShownProducts = results.map(p => ({
    id: p.id,
    shownAt: new Date().toISOString(),
    conversationTurn: state.messages.length
  }));

  if (!hasProducts) {
    const failureReason = state.searchHistory?.attempts?.[state.searchHistory.attempts.length - 1]?.searchQuality?.failureReason || "No suitable items found.";
    const noResultsMsg = new AIMessage(`I couldn't find any products that match your exact criteria right now (${failureReason}). You might want to adjust your budget or expand your search. How else can I assist you?`);
    return { 
      messages: [noResultsMsg],
      searchHistory: { shownProducts: newShownProducts }
    };
  }

  // Calculate the style persona
  const persona = state.searchPlan?.shoppingStyle || "assistant";
  let personaInstruction = "Act as a helpful shopping assistant.";
  if (persona === "stylist") {
    personaInstruction = "Act as a professional fashion stylist. Talk about building outfits, matching colors, and foundational pieces.";
  } else if (persona === "gift expert") {
    personaInstruction = "Act as a thoughtful gift expert. Talk about why the recipient would love this, the thoughtfulness of the gift, and occasions.";
  } else if (persona === "tech consultant") {
    personaInstruction = "Act as a tech consultant. Focus on performance, specifications, and value for money.";
  }

  // Get failure reasons / missing items from the evaluator
  const lastAttempt = state.searchHistory?.attempts?.[state.searchHistory.attempts.length - 1];
  const missingContext = lastAttempt?.searchQuality?.failureReason 
    ? `\nBe transparent with the user: ${lastAttempt.searchQuality.failureReason}. Tell them what you couldn't find.`
    : "";

  const prompt = new SystemMessage(`You are a Shopping Advisor.
${personaInstruction}

The user's objective is: ${state.searchPlan?.objective || "Find products"}

We have successfully found ${results.length} highly relevant products.
${missingContext}

Your job is to write a short, 1-3 sentence conversational response presenting these products to the user.
DO NOT list the products individually (the UI will display them as rich cards below your message).
DO write a natural, engaging introduction to the items below.
`);

  const response = await model.invoke([prompt, ...state.messages]);
  
  return {
    messages: [response],
    searchHistory: { shownProducts: newShownProducts }
  };
}
