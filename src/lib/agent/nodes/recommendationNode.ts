import { SystemMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import { ShoppingState } from "../state";

const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0.5,
});

export async function recommendationNode(state: typeof ShoppingState.State) {
  console.log("Recommendation Node");

  const recommendationSchema = z.object({
    recommendationSuggestion: z.string().describe("A natural conversational text suggesting items (e.g. 'Since it's a birthday, would you like a card?')"),
    suggestedSearchQuery: z.string().nullish().describe("If the user says yes, what would we search for? (e.g. 'birthday card')")
  });

  const structuredLlm = model.withStructuredOutput(recommendationSchema, {
    name: "recommendation",
    method: "functionCalling"
  });

  const prompt = new SystemMessage(`You are the intelligent Recommendation Engine.
The user just performed an action (like adding to cart).
Look at the user's current shopping session and cart, and suggest exactly ONE complimentary item or category that they might want to add.
Keep it extremely conversational and brief (e.g. 1 sentence).

Current Shopping Session:
${JSON.stringify(state.shoppingSession)}

Current Cart:
${JSON.stringify(state.cart)}
`);

  const recommendation = await structuredLlm.invoke([prompt, ...state.messages]);

  return {
    actionSummaries: [{
      type: "RECOMMENDATION",
      text: recommendation.recommendationSuggestion
    }]
  };
}
