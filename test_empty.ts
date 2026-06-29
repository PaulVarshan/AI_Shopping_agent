import { loadEnvConfig } from '@next/env';
loadEnvConfig(process.cwd());

import { app } from './src/lib/agent/graph';
import { HumanMessage } from '@langchain/core/messages';

async function test() {
  try {
    console.log("--- Testing 'Hi i want outfits for a business meeting' ---");
    const m = new HumanMessage("Hi i want outfits for a business meeting");
    
    const stream = await app.stream({ messages: [m] }, { streamMode: "values" });
    
    for await (const chunk of stream) {
      console.log("-------------------");
      if (chunk.intent) console.log("Intent:", chunk.intent);
      if (chunk.shoppingContext) console.log("Context keywords:", chunk.shoppingContext.keywords);
      if (chunk.searchResults) console.log("Search Results Length:", chunk.searchResults.length);
      
      const lastMsg = chunk.messages[chunk.messages.length - 1];
      if (lastMsg._getType() === 'ai') {
        console.log("AI Message:", lastMsg.content);
      }
    }
  } catch(e) {
    console.error(e);
  }
}
test();
