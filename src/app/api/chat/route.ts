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

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (type: string, data: any) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type, ...data })}\n\n`));
        };

        try {
          let finalState: any = null;
          sendEvent("progress", { message: "Starting agent..." });

          // Stream node updates to show progress
          for await (const chunk of await app.stream(initialState, { streamMode: "updates" })) {
            const nodeName = Object.keys(chunk)[0];
            const nodeUpdate = chunk[nodeName];
            
            let progressMessage = "Thinking...";
            if (nodeName === "analyzeIntent") progressMessage = "Analyzing your request...";
            else if (nodeName === "shoppingPlannerNode") progressMessage = "Planning actions...";
            else if (nodeName === "searchPlannerNode") progressMessage = "Formulating search query...";
            else if (nodeName === "searchProducts") progressMessage = "Searching catalog...";
            else if (nodeName === "fastFilteringNode") progressMessage = "Filtering results...";
            else if (nodeName === "relevanceScoringNode") progressMessage = "Scoring products...";
            else if (nodeName === "searchEvaluatorNode") progressMessage = "Evaluating results...";
            else if (nodeName === "shoppingAdvisorNode") progressMessage = "Analyzing products...";
            else if (nodeName === "cartNode") progressMessage = "Updating cart...";
            else if (nodeName === "checkoutNode") progressMessage = "Preparing checkout...";
            else if (nodeName === "paymentNode") progressMessage = "Processing payment...";
            else if (nodeName === "responseGeneratorNode") progressMessage = "Writing response...";

            sendEvent("progress", { message: progressMessage, node: nodeName });
            
            // Accumulate the state for the final payload
            if (!finalState) finalState = { ...initialState };
            
            // Basic manual accumulation for the fields we care about
            if (nodeUpdate.messages) finalState.messages = [...finalState.messages, ...(Array.isArray(nodeUpdate.messages) ? nodeUpdate.messages : [nodeUpdate.messages])];
            if (nodeUpdate.searchResults !== undefined) finalState.searchResults = nodeUpdate.searchResults;
            if (nodeUpdate.finalResponse !== undefined) finalState.finalResponse = nodeUpdate.finalResponse;
            if (nodeUpdate.cart !== undefined) finalState.cart = nodeUpdate.cart;
            if (nodeUpdate.cartVersion !== undefined) finalState.cartVersion = nodeUpdate.cartVersion;
            if (nodeUpdate.shoppingSession !== undefined) finalState.shoppingSession = { ...finalState.shoppingSession, ...nodeUpdate.shoppingSession };
            if (nodeUpdate.productContext !== undefined) finalState.productContext = { ...finalState.productContext, ...nodeUpdate.productContext };
            if (nodeUpdate.customerProfile !== undefined) finalState.customerProfile = { ...finalState.customerProfile, ...nodeUpdate.customerProfile };
          }

          // Get the final generated response text
          let responseText = "";
          if (finalState.finalResponse && finalState.finalResponse.text) {
            responseText = finalState.finalResponse.text;
          } else if (finalState.messages && finalState.messages.length > 0) {
            const finalMessage = finalState.messages[finalState.messages.length - 1];
            responseText = typeof finalMessage.content === 'string' ? finalMessage.content : JSON.stringify(finalMessage.content);
          }

          const products = finalState.searchResults || [];
          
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
            // Save AI message asynchronously so we don't block the stream ending
            prisma.message.create({
              data: {
                conversation_id: currentConversationId,
                role: 'assistant',
                content: responseText,
                context: products.length > 0 ? JSON.parse(JSON.stringify(products)) : null
              }
            }).catch(e => console.error("Error saving message", e));
          }

          // Send the final result
          sendEvent("result", {
            message: responseText,
            quickReplies: finalState.finalResponse?.quickReplies || [],
            products: products,
            productGroups: productGroups,
            cart: finalState.cart,
            cartVersion: finalState.cartVersion,
            shoppingSession: finalState.shoppingSession,
            productContext: finalState.productContext,
            customerProfile: finalState.customerProfile,
            conversationId: currentConversationId
          });

          controller.close();
        } catch (error) {
          console.error("Stream error:", error);
          sendEvent("error", { message: "Internal server error" });
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error: any) {
    console.error('Error in chat API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
