import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

export async function createMCPClient() {
  const transport = new StreamableHTTPClientTransport(new URL("https://mcp.kapruka.com/mcp"));
  const client = new Client(
    { name: "kapruka-shopping-agent", version: "1.0.0" },
    { capabilities: {} }
  );

  await client.connect(transport);
  return { client, transport };
}

export async function callMCPTool(toolName: string, args: any) {
  const { client, transport } = await createMCPClient();
  try {
    const response = await client.callTool({
      name: toolName,
      arguments: args,
    });
    return response;
  } finally {
    // Connect-per-request: close the transport after the call
    try {
      await transport.close();
    } catch(e) {
      console.warn("Error closing MCP transport", e);
    }
  }
}
