import { analyzeIntent } from "./src/lib/agent/nodes/analyzeIntent";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

async function test() {
  try {
    const m1 = new HumanMessage("outfits for a business meeting");
    const m2 = new AIMessage("I found some stylish business outfits for your meeting!");
    const m3 = new HumanMessage("under 4000");
    const m4 = new AIMessage("I found some great business outfits under 4000 for you!");
    const m5 = new HumanMessage("When i say under 400 . meaning the budget is changing dont recommend for the old budget");

    const state = {
      messages: [m1, m2, m3, m4, m5],
      isShoppingRelated: true,
      intent: null,
      language: "english",
      shoppingContext: null,
      searchResults: []
    };

    const out = await analyzeIntent(state as any);
    console.log("Output:", JSON.stringify(out, null, 2));
  } catch (e) {
    console.error(e);
  }
}
test();
