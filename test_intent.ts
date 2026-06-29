import { app } from './src/lib/agent/graph.ts';
import { HumanMessage, AIMessage } from '@langchain/core/messages';

async function test() {
  const m1 = new HumanMessage("outfits for a business meeting");
  const s1 = await app.invoke({ messages: [m1] });
  console.log("S1 context:", s1.shoppingContext);

  const m2 = new AIMessage("Here are some outfits.");
  const m3 = new HumanMessage("under 4000");
  const s2 = await app.invoke({ messages: [m1, m2, m3] });
  console.log("S2 context:", s2.shoppingContext);

  const m4 = new AIMessage("Here are outfits under 4000.");
  const m5 = new HumanMessage("When i say under 400 . meaning the budget is changing dont recommend for the old budget");
  const s3 = await app.invoke({ messages: [m1, m2, m3, m4, m5] });
  console.log("S3 context:", s3.shoppingContext);
  console.log("S3 message:", s3.messages[s3.messages.length - 1].content);
}
test();
