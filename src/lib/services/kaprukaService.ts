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
    if (Array.isArray(response.content) && response.content.length > 0) {
      const textResponse = response.content.find((c: any) => c.type === "text")?.text;
      if (textResponse) {
        try {
          const parsed = JSON.parse(textResponse);
          products = Array.isArray(parsed) ? parsed : (parsed.results || parsed.items || parsed.products || []);
        } catch (e) {
          console.log("Kapruka MCP returned non-JSON (likely no products found):", textResponse.substring(0, 50));
        }
      }
    }
    console.log("Products Returned:", products.length);
    return products;
  } catch (error) {
    console.error("Error in kapruka_search_products MCP call:", error);
    return [];
  }
}
