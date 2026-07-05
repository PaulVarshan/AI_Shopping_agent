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
    goalConfidence: z.number().describe("Confidence score (0-1) in your understanding. If < 0.7, set needClarification to true."),
    missingFields: z.array(z.string()).nullish().describe("Fields that are materially missing (e.g. 'budget', 'gender')."),
    questionsToAsk: z.array(z.object({
      key: z.string().describe("The missing field key"),
      question: z.string().describe("A friendly question for this specific field.")
    })).max(2).nullish().describe("Up to 2 most important missing questions to ask right now."),
    messageToUser: z.string().nullish().describe("The conversational message to ask the questions, explaining WHY you are asking. Use a friendly tone, like a knowledgeable shop assistant. Required if needClarification is true."),
    searchPlan: z.object({
      objective: z.string().describe("The overarching goal (e.g. 'Help the user build a professional outfit under 20k')."),
      searchMode: z.string().describe("Dynamic mode, e.g. 'specific_product', 'occasion', 'bundle', 'broad_interest'."),
      shoppingStyle: z.string().describe("The persona to adopt later, e.g. 'stylist', 'gift expert', 'tech consultant'."),
      expectedCategories: z.array(z.string()).nullish().describe("List of product categories expected (e.g. ['formal shirt', 'trouser', 'shoes']). Optional for specific products."),
      constraints: z.object({
        budget: z.number().nullish(),
        gender: z.string().nullish(),
        occasion: z.string().nullish(),
      }).passthrough().nullish().describe("Any extracted constraints from the context.")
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
   - For items where a broad search is fine (e.g., 'formal wear' without gender), ASSUME 'unknown' and show options. Let the user narrow it down later.
   - For extremely vague inputs (e.g., 'I am going to a party'), do NOT assume they want a specific thing like an outfit! They might want gifts, decorations, or food. First, politely ask WHAT they are looking to buy for the occasion.
   - For very broad categories (e.g., 'a gift', 'clothes', 'electronics') where searching would require you to blindly guess specific products, do NOT invent arbitrary items to search for. Instead, ask a clarifying question to narrow it down (e.g., 'Who is the gift for and what do they like?').
   - If the user explicitly rejects a category (e.g., 'I don't need clothes') or their intent is still unclear, DO NOT guess and jump to random other products. Ask a clarifying question to find out what they DO want (e.g., 'Got it! Are you looking for a gift, accessories, or something else?').
   - For complex items (e.g., 'laptop'), you may need to ask for budget or usage.
4. If you DO need clarification (or goalConfidence < 0.7):
   - Ask ONLY the 1 or 2 most important missing pieces of information. Make it incremental. Don't ask a questionnaire.
   - In your messageToUser, explain WHY you are asking, and try to naturally get the budget if relevant.
   - Sound like a friendly, polite, and knowledgeable shop assistant.
5. If you DO NOT need clarification (or have enough info):
   - Generate a 'searchPlan' identifying the objective, dynamic searchMode, shoppingStyle, constraints, and expectedCategories if applicable.

Current Context:
${JSON.stringify(state.shoppingContext || {})}
`);

  const plan = await structuredLlm.invoke([prompt, ...state.messages]);
  
  if (plan.needClarification && plan.messageToUser) {
    return {
      pendingClarification: {
        active: true,
        confidence: plan.goalConfidence,
        missingFields: plan.missingFields || [],
        questions: plan.questionsToAsk || []
      },
      messages: [new AIMessage(plan.messageToUser)]
    };
  } else {
    return {
      pendingClarification: {
        active: false,
        confidence: plan.goalConfidence,
        missingFields: [],
        questions: []
      },
      searchPlan: plan.searchPlan ? {
        objective: plan.searchPlan.objective,
        searchMode: plan.searchPlan.searchMode,
        shoppingStyle: plan.searchPlan.shoppingStyle,
        goalConfidence: plan.goalConfidence,
        expectedCategories: plan.searchPlan.expectedCategories || undefined,
        constraints: plan.searchPlan.constraints || undefined,
      } : { 
        objective: "General Search", 
        searchMode: "broad_interest", 
        shoppingStyle: "assistant", 
        goalConfidence: plan.goalConfidence 
      }
    };
  }
}
