import { callMCPTool } from "../mcp/client";

export async function searchProducts(query: string, budget: number | null) {
  console.log("--- Kapruka Service: searchProducts ---");
  console.log("Search Query:", query);
  console.log("Budget:", budget);

  const args: any = { 
    params: {
      q: query,
      response_format: "json"
    }
  };
  if (budget !== null) {
    args.params.max_price = budget;
  }

  try {
    const response = await callMCPTool("kapruka_search_products", args);
    
    let products = [];
    if (response.content && response.content.length > 0) {
      const textResponse = response.content.find((c: any) => c.type === "text")?.text;
      if (textResponse) {
        // Parse the text which is usually JSON from MCP tools
        const parsed = JSON.parse(textResponse);
        // Sometimes it returns { items: [...] }, sometimes just [...]
        products = Array.isArray(parsed) ? parsed : (parsed.results || parsed.items || parsed.products || []);
      }
    }
    console.log("Products Returned:", products.length);
    return products;
  } catch (error) {
    console.error("Error in kapruka_search_products MCP call:", error);
    return [];
  }
}
