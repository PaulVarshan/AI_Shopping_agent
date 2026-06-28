import { AIMessage } from "@langchain/core/messages";
import { ShoppingState } from "../state";

export async function greetingNode(state: typeof ShoppingState.State) {
  console.log("Greeting Node", state);
  const language = state.language;
  const isFirstMessage = state.messages.filter(m => m._getType() === 'human').length <= 1;
  const currentHour = new Date().getHours();
  
  let timeGreeting = "";
  if (currentHour >= 5 && currentHour < 12) {
    timeGreeting = "Good morning! ";
  } else if (currentHour >= 12 && currentHour < 17) {
    timeGreeting = "Good afternoon! ";
  } else if (currentHour >= 17 || currentHour < 5) {
    timeGreeting = "Good evening! ";
  }

  const englishGreetings = [
    `${timeGreeting}How can I help you today?`,
    "Hi there! What can I help you with today?",
    "Welcome! I'm here to help you find what you need.",
    "Hey! What are you looking for today?",
    `${timeGreeting}What can I help you find today?`
  ];

  const sinhalaGreetings = [
    "ආයුබෝවන්! 😊 අද ඔබට මොනවද හොයන්න ඕන?",
    "ආයුබෝවන්! අද මම ඔබට උදව් කරන්න සූදානම්. මොනවද අවශ්‍ය?",
    "හෙලෝ! 😊 අද ඔබට හොයන්නේ මොන වගේ දෙයක්ද?",
    "ආයුබෝවන්! අද ඔබට සුදුසුම භාණ්ඩ හොයාගන්න මම උදව් කරන්නම්.",
    "සාදරයෙන් පිළිගන්නවා! 😊 අද ඔබට මොනවද අවශ්‍ය?",
    "ආයුබෝවන්! ඔබට අවශ්‍ය භාණ්ඩ හොයාගන්න මම උදව් කරන්නම්. අද මොනවද හොයන්නේ?",
    "හෙලෝ! අද ඔබේ shopping එකට මම උදව් කරන්නම්. 😊",
    "ආයුබෝවන්! අද ඔබට මොනවද මිලදී ගන්න ඕන?",
    "ආයුබෝවන්! 😊 කොහොමද ඉතින්? අද මොනවද හොයන්නේ?",
    "හෙලෝ! 😊 අද ඔබට මොනවද උදව් ඕන?"
  ];

  if (currentHour >= 5 && currentHour < 12) {
    sinhalaGreetings.push("සුභ උදෑසනක්! ☀️ අද ඔබට මොනවද හොයන්න ඕන?");
  } else if (currentHour >= 17 || currentHour < 5) {
    sinhalaGreetings.push("සුභ සන්ධ්‍යාවක්! 😊 අද ඔබට මොනවද උදව් කරන්න පුළුවන්?");
  }

  const singlishGreetings = [
    "Hello! Ada oyata monawada hoyanne?",
    "Hi! Kohomada ada mama oyata udaw karanne?",
    "Welcome! Oyata one dewal hoyaganna mama udaw karannam.",
  ];

  let responseText = englishGreetings[Math.floor(Math.random() * englishGreetings.length)];
  
  if (language === "sinhala") {
    responseText = sinhalaGreetings[Math.floor(Math.random() * sinhalaGreetings.length)];
  } else if (language === "singlish") {
    responseText = singlishGreetings[Math.floor(Math.random() * singlishGreetings.length)];
  }

  // First time greeting
  if (isFirstMessage) {
    if (language === "sinhala") {
      responseText = "ආයුබෝවන්! 😊 මම ඔබට භාණ්ඩ සොයාගැනීමට, සංසන්දනය කිරීමට සහ හොඳම තේරීම කරන්න උදව් කරන AI Shopping Assistant කෙනෙක්. අද ඔබට මොනවද හොයන්නේ?";
    } else if (language === "singlish") {
      responseText = "Hello! Mama oyalage AI shopping assistant. Mata puluwan products hoyanna, options compare karanna saha delivery check karanna udaw karanna. " + responseText;
    } else {
      responseText = `Hello! I'm your AI shopping assistant. I can help you discover products, compare options, check delivery availability, and more. ${responseText}`;
    }
  }

  return { messages: [new AIMessage(responseText)] };
}
