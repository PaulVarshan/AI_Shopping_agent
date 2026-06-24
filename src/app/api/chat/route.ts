import { NextResponse } from 'next/server';
import { app } from '../../../lib/agent/graph';
import { HumanMessage } from '@langchain/core/messages';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { message } = body;

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Message is required and must be a string' },
        { status: 400 }
      );
    }

    // Invoke the LangGraph app with the user's message
    const state = await app.invoke({
      messages: [new HumanMessage(message)],
    });

    // The final state's messages array will end with the AI's response
    const finalMessage = state.messages[state.messages.length - 1];

    return NextResponse.json({
      message: finalMessage.content,
      products: state.searchResults || []
    });
  } catch (error) {
    console.error('Error in chat API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
