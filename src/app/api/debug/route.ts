import { NextResponse } from 'next/server';
import { app } from '../../../lib/agent/graph';
import { HumanMessage, AIMessage } from '@langchain/core/messages';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const inputMessages = body.messages.map((m: any) => 
      m.role === 'user' ? new HumanMessage(m.content) : new AIMessage(m.content)
    );

    const state = await app.invoke({
      messages: inputMessages,
    });

    return NextResponse.json({ state });
  } catch (error: any) {
    return NextResponse.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
}
