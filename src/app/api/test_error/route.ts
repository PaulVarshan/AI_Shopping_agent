import { NextResponse } from 'next/server';
import { app } from '../../../lib/agent/graph';
import { HumanMessage, AIMessage } from '@langchain/core/messages';

export async function GET() {
  try {
    const inputMessages = [
      new HumanMessage("outfits for a business meeting"),
      new AIMessage("I couldn't find any specific business meeting outfits for you."),
      new HumanMessage("formal shirts")
    ];

    const state = await app.invoke({
      messages: inputMessages,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
}
