import { NextResponse } from 'next/server';
import { app } from '../../../lib/agent/graph';
import { HumanMessage, AIMessage } from '@langchain/core/messages';

export async function GET() {
  try {
    const msg1 = new HumanMessage("outfits for a business meeting");
    const msg2 = new AIMessage("I found some great options for business outfits that would be perfect for your meeting!");
    const msg3 = new HumanMessage("Hi i have to attend a business meeting i need outfits for that for under 6000");

    const state = await app.invoke({
      messages: [msg1, msg2, msg3],
    });

    return NextResponse.json({ state });
  } catch (error: any) {
    return NextResponse.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
}
