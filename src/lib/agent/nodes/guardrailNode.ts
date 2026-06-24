import { AIMessage } from "@langchain/core/messages";
import { ShoppingState } from "../state";

export async function guardrailNode(state: typeof ShoppingState.State) {
  console.log("Guardrail Node", state);
  const language = state.language;
  let responseText = "I'm designed to help with shopping, product recommendations, and orders only.";
  
  if (language === "sinhala") {
    responseText = "මම නිර්මාණය කර ඇත්තේ සාප්පු සවාරි සහ භාණ්ඩ තෝරාගැනීමට උදවු කිරීමට පමණයි.";
  } else if (language === "singlish") {
    responseText = "Mama design karala thiyenne shopping walata saha products recommend karanna witharai.";
  }

  return { messages: [new AIMessage(responseText)] };
}
