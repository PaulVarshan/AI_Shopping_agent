import { NextResponse } from 'next/server';
import { app } from '../../../lib/agent/graph';
import { HumanMessage, AIMessage } from '@langchain/core/messages';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { message, messages } = body;

    let inputMessages = [];
    if (messages && Array.isArray(messages)) {
      inputMessages = messages.map((m: any) => 
        m.role === 'user' ? new HumanMessage(m.content) : new AIMessage(m.content)
      );
    } else if (message) {
      inputMessages = [new HumanMessage(message)];
    }

    if (inputMessages.length === 0) {
      return NextResponse.json(
        { error: 'Messages are required' },
        { status: 400 }
      );
    }

    // Invoke the LangGraph app with the user's message history
    const state = await app.invoke({
      messages: inputMessages,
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
