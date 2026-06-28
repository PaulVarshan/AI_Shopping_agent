import { callMCPTool } from "./src/lib/mcp/client.js";

async function run() {
  const response = await callMCPTool("kapruka_search_products", {
    params: {
      q: "chocolate",
      response_format: "json",
      max_price: 4000
    }
  });
  console.log("Response length:", response.content?.length);
  if (response.content && response.content.length > 0) {
    const text = response.content.find((c: any) => c.type === "text")?.text;
    console.log(text.substring(0, 500));
  }
}

run().catch(console.error);
