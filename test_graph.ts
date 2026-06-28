import { app } from "./src/lib/agent/graph";
import { HumanMessage } from "@langchain/core/messages";

async function run() {
  const state = await app.invoke({
    messages: [new HumanMessage("for under 4000rps chocolate")]
  });
  console.log("Budget:", state.budget);
  console.log("Query:", state.searchQuery);
  console.log("Results count:", state.searchResults?.length);
}

run().catch(console.error);
