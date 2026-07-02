import { SystemMessage, AIMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import { ShoppingState } from "../state";

const model = new ChatOpenAI({
  modelName: "gpt-4o-mini",
  temperature: 0.3,
});

export async function shoppingPlannerNode(state: typeof ShoppingState.State) {
  console.log("Shopping Planner Node", state.shoppingContext);

  const plannerSchema = z.object({
    understandGoal: z.string().describe("Your understanding of the user's shopping goal."),
    needClarification: z.boolean().describe("Whether you need more information to make a good recommendation. False if you can make a reasonable assumption."),
    confidence: z.number().describe("Confidence score (0-1) in your understanding."),
    missingFields: z.array(z.string()).nullish().describe("Fields that are materially missing (e.g. 'budget', 'gender')."),
    questionsToAsk: z.array(z.object({
      key: z.string().describe("The missing field key"),
      question: z.string().describe("A friendly question for this specific field.")
    })).max(2).nullish().describe("Up to 2 most important missing questions to ask right now."),
    messageToUser: z.string().nullish().describe("The conversational message to ask the questions, explaining WHY you are asking. Use a friendly tone, like a knowledgeable shop assistant. Required if needClarification is true."),
    shoppingPlan: z.object({
      categories: z.array(z.string()).describe("List of product categories to search for (e.g., ['formal shirt', 'trouser', 'shoes'])."),
      reasoning: z.string().describe("Reasoning for this shopping plan.")
    }).nullish().describe("The generated shopping plan. Required if needClarification is false.")
  });

  const structuredLlm = model.withStructuredOutput(plannerSchema, {
    name: "shopping_planner",
    method: "functionCalling"
  });

  const prompt = new SystemMessage(`You are the 'brain' and Shopping Planner for a Sri Lankan AI shopping assistant.
Your job is to:
1. Understand the user's goal based on their messages and current context.
2. Determine if critical missing info exists.
3. Apply the "Assumption vs Question Policy":
   - ONLY interrupt the user and ask questions if the missing information materially changes the recommendations.
   - For simple items (e.g., 'chocolates'), do NOT ask questions. Proceed directly.
   - For items where a broad search is fine (e.g., 'formal wear' without gender), ASSUME 'unknown' and show both men's and women's options. Let the user narrow it down later.
   - For extremely vague inputs (e.g., 'I am going to a party'), do NOT assume they want a specific thing like an outfit! They might want gifts, decorations, or food. First, politely ask WHAT they are looking to buy for the occasion.
   - For complex items (e.g., 'laptop'), you may need to ask for budget or usage.
4. If you DO need clarification:
   - Ask ONLY the 1 or 2 most important missing pieces of information. Make it incremental. Don't ask a questionnaire.
   - In your messageToUser, explain WHY you are asking, and try to naturally get the budget if relevant (e.g., 'To recommend options that fit your budget, roughly how much would you like to spend?').
   - Sound like a friendly, polite, and knowledgeable shop assistant. If the user's request is vague, say something like "That sounds fun! What exactly are we shopping for today?"
5. If you DO NOT need clarification (or have enough info):
   - Generate a 'shoppingPlan' with specific product categories to search for, and the reasoning behind it (e.g. 'A business meeting requires a complete formal kit...').

Current Context:
${JSON.stringify(state.shoppingContext || {})}
`);

  const plan = await structuredLlm.invoke([prompt, ...state.messages]);
  
  if (plan.needClarification && plan.messageToUser) {
    return {
      pendingClarification: {
        active: true,
        confidence: plan.confidence,
        missingFields: plan.missingFields || [],
        questions: plan.questionsToAsk || []
      },
      messages: [new AIMessage(plan.messageToUser)]
    };
  } else {
    return {
      pendingClarification: {
        active: false,
        confidence: plan.confidence,
        missingFields: [],
        questions: []
      },
      shoppingPlan: plan.shoppingPlan || { categories: [state.shoppingContext?.category || "general"], reasoning: "Direct search" }
    };
  }
}
