import { AIMessage } from "@langchain/core/messages";
import { ShoppingState } from "../state";

export async function smalltalkNode(state: typeof ShoppingState.State) {
  console.log("Smalltalk Node", state);
  const language = state.language;
  
  let responseText = "I'm doing well, thanks! What can I help you find today?";
  
  if (language === "sinhala") {
    responseText = "මම හොඳින් ඉන්නවා, ස්තූතියි! අද ඔබට මොනවාද සොයන්න ඕන?";
  } else if (language === "singlish") {
    responseText = "Mama hondin innawa, thank you! Ada oyata monawada hoyanne?";
  }

  return { messages: [new AIMessage(responseText)] };
}
