import { NextResponse } from 'next/server';
import { app } from '../../../lib/agent/graph';
import { HumanMessage, AIMessage } from '@langchain/core/messages';
import { createClient } from '../../../lib/supabase/server';
import { prisma } from '../../../lib/prisma/client';

export const maxDuration = 60; // Allow Vercel to run this function for up to 60 seconds

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { message, messages, cart, cartVersion, shoppingSession, productContext, customerProfile, conversationId } = body;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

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

    let currentConversationId = conversationId;

    if (user) {
      if (!currentConversationId) {
        // Create new conversation
        const conversation = await prisma.conversation.create({
          data: {
            profile_id: user.id,
            title: message ? message.substring(0, 50) : "New Chat",
          }
        });
        currentConversationId = conversation.id;
      }

      // Save user message
      await prisma.message.create({
        data: {
          conversation_id: currentConversationId,
          role: 'user',
          content: message || inputMessages[inputMessages.length - 1].content.toString()
        }
      });
    }

    // Prepare initial state
    const initialState: any = { messages: inputMessages };
    if (cart) initialState.cart = cart;
    if (cartVersion !== undefined) initialState.cartVersion = cartVersion;
    if (shoppingSession) initialState.shoppingSession = shoppingSession;
    if (productContext) initialState.productContext = productContext;
    if (customerProfile) initialState.customerProfile = customerProfile;
    
    // Clear out volatile planner state for the new turn
    initialState.plannerActions = [];
    initialState.actionSummaries = [];
    initialState.finalResponse = null;

    // Invoke the LangGraph app
    const state = await app.invoke(initialState);

    // Get the final generated response text
    let responseText = "";
    if (state.finalResponse && state.finalResponse.text) {
      responseText = state.finalResponse.text;
    } else {
      const finalMessage = state.messages[state.messages.length - 1];
      responseText = finalMessage ? (typeof finalMessage.content === 'string' ? finalMessage.content : JSON.stringify(finalMessage.content)) : "";
    }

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

    if (user && currentConversationId) {
      // Save AI message
      await prisma.message.create({
        data: {
          conversation_id: currentConversationId,
          role: 'assistant',
          content: responseText,
          context: products.length > 0 ? JSON.parse(JSON.stringify(products)) : null
        }
      });
    }

    return NextResponse.json({
      message: responseText,
      quickReplies: state.finalResponse?.quickReplies || [],
      products: products,
      productGroups: productGroups,
      cart: state.cart,
      cartVersion: state.cartVersion,
      shoppingSession: state.shoppingSession,
      productContext: state.productContext,
      customerProfile: state.customerProfile,
      conversationId: currentConversationId
    });
  } catch (error: any) {
    console.error('Error in chat API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
