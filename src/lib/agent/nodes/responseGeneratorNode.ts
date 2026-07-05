import { SystemMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import { ShoppingState } from "../state";

const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0.2,
});

export async function responseGeneratorNode(state: typeof ShoppingState.State) {
  console.log("Response Generator Node");

  // If a node explicitly bypassed generation and set finalResponse, use it.
  if (state.finalResponse && state.finalResponse.text) {
    return {
      messages: [{ role: "assistant", content: state.finalResponse.text }]
    };
  }

  // If no action summaries, maybe just acknowledge or fallback.
  if (!state.actionSummaries || state.actionSummaries.length === 0) {
    return {
      messages: [{ role: "assistant", content: "I'm not sure how to respond to that. Could you clarify?" }]
    };
  }

  const responseSchema = z.object({
    finalText: z.string().describe("The polished, conversational message that combines all actions taken."),
    quickReplies: z.array(z.string()).nullish().describe("2-3 quick reply options for the user.")
  });

  const structuredLlm = model.withStructuredOutput(responseSchema, {
    name: "response_generator",
    method: "functionCalling"
  });

  const prompt = new SystemMessage(`You are a friendly, expert Sri Lankan shopping assistant.
Your job is to synthesize a final response for the user based on the actions that were just executed in the backend.

Here is the list of action summaries that just happened:
${JSON.stringify(state.actionSummaries, null, 2)}

Rules for synthesis:
1. Acknowledge what was done (e.g. "I've added the cake to your cart!").
2. Include any recommendations exactly as they were provided in the summary.
3. If search results were found, mention the categories of what was found, but DO NOT list individual items or prices.
4. Keep the tone warm, concise, and helpful.
5. If there is an error in the summary, apologize and explain what went wrong politely.
6. The frontend will automatically display UI cards for products or the cart, so you only need to write the conversational text.

Generate the final combined text.`);

  const response = await structuredLlm.invoke([prompt, ...state.messages]);

  return {
    finalResponse: { text: response.finalText, quickReplies: response.quickReplies },
    messages: [{ role: "assistant", content: response.finalText }]
  };
}
