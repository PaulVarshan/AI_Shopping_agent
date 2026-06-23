import { StateGraph, MessagesAnnotation } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";

// Define the AI model to use
const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0,
});

// Define the main node that invokes the model
async function callModel(state: typeof MessagesAnnotation.State) {
  const response = await model.invoke(state.messages);
  
  // We return the response as an array of messages to be appended to the state
  return { messages: [response] };
}

// Create the LangGraph workflow
const workflow = new StateGraph(MessagesAnnotation)
  .addNode("agent", callModel)
  .addEdge("__start__", "agent") // Start with the agent node
  .addEdge("agent", "__end__");  // End after the agent replies

// Compile the graph into an executable app
export const app = workflow.compile();
