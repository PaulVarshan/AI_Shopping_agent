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

    const products = state.searchResults || [];
    
    // Group products by keyword
    const productGroups: { title: string; products: any[] }[] = [];
    const groupedMap = new Map();
    
    products.forEach((p: any) => {
      let kw = 'Products';
      if (p._scores && p._scores.displayCategory) {
        kw = p._scores.displayCategory;
      } else if (p._searchEvidence && p._searchEvidence.query) {
        kw = p._searchEvidence.query;
      } else if (p._searchKeyword) {
        kw = p._searchKeyword; // legacy support
      }
      
      if (!groupedMap.has(kw)) groupedMap.set(kw, []);
      groupedMap.get(kw).push(p);
    });
    
    groupedMap.forEach((prods, kw) => {
      productGroups.push({ title: kw, products: prods });
    });

    return NextResponse.json({
      message: finalMessage.content,
      products: products,
      productGroups: productGroups
    });
  } catch (error: any) {
    console.error('Error in chat API:', error);
    require('fs').appendFileSync('api_error.log', new Date().toISOString() + '\\n' + error.stack + '\\n\\n');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
