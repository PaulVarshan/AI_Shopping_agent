import { SystemMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { ShoppingState } from "../state";

const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0.7,
});

export async function smalltalkNode(state: typeof ShoppingState.State) {
  console.log("Smalltalk Node", state);
  
  const prompt = new SystemMessage(`You are a friendly, empathetic Sri Lankan e-commerce shopping assistant.
The user just engaged in small talk, shared something personal, or made a general statement.
Respond to them naturally and empathetically. If they share bad news or complain (e.g. "I had a fight with my wife"), be sympathetic and gently suggest how you might help (e.g. "I'm so sorry to hear that. Sometimes a thoughtful gift like flowers or her favorite chocolates can help smooth things over. Would you like me to find something nice for her?").
Keep your response brief (1-3 sentences).
The user's language is: ${state.language || 'english'}
`);

  try {
    const response = await model.invoke([prompt, ...state.messages]);
    return { messages: [response] };
  } catch (error) {
    console.error("Smalltalk node error:", error);
    // Fallback if LLM fails
    return { messages: [{ role: "assistant", content: "I'm here to help! What can I find for you today?" }] };
  }
}
