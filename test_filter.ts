import { filterProductsNode } from './src/lib/agent/nodes/filterProductsNode.ts';
import { HumanMessage } from "@langchain/core/messages";

const testState: any = {
  messages: [new HumanMessage("i need some formal clothes fro a function")],
  shoppingContext: { category: "formal clothes" },
  searchResults: [
    {
      id: 'EF_PC_CLOT0V160POD02119FDP',
      title: 'Adam Cotton Shirt For Men- Olive',
      price: { amount: 4950 },
      category: { name: 'General' }
    },
    {
      id: 'EF_PC_CLOT0V2248POD01300P',
      title: 'Father S Day Gentleman Pack',
      price: { amount: 6680 },
      category: { name: 'General' }
    },
    {
      id: 'EF_PC_CLOT0V2096POD01746FD',
      title: 'White Dobby Formal Slim Fit Shirt',
      price: { amount: 8650 },
      category: { name: 'General' }
    }
  ]
};

async function runTest() {
  const result = await filterProductsNode(testState);
  console.log("Filtered results length:", result.searchResults.length);
  console.log("Filtered results:", result.searchResults);
}

runTest();
