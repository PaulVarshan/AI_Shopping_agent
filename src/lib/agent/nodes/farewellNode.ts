import { AIMessage } from "@langchain/core/messages";
import { ShoppingState } from "../state";

export async function farewellNode(state: typeof ShoppingState.State) {
  console.log("Farewell Node", state);
  const language = state.language;
  
  let responseText = "Thanks for stopping by! Have a wonderful day, and feel free to come back anytime.";
  
  if (language === "sinhala") {
    responseText = "පැමිණියාට ස්තූතියි! සුබ දවසක්, ඕනෑම වේලාවක නැවත පැමිණෙන්න.";
  } else if (language === "singlish") {
    responseText = "Aawata thanks! Suba dawasak, onema welawaka aith enna.";
  }

  return { messages: [new AIMessage(responseText)] };
}
