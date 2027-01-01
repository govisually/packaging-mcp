import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { tools } from "./tools.mjs";

const endpoint = "https://govisually.com/free-tools/packaging-mcp/api/v1/";
serveStdio(() => {
  const server = new McpServer(
    { name: "govisually-packaging", version: "1.1.0" },
    {
      instructions:
        "Use query for public codes and id for saved record keys. Report missing inputs. Cite the source and review date. Respect scope and missing coverage. No compliance decisions or artwork licences.",
    },
  );
  for (const [name, [description, inputSchema]] of Object.entries(tools)) {
    server.registerTool(
      name,
      {
        description,
        inputSchema,
        annotations: {
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: true,
        },
      },
      async (input) => {
        try {
          const response = await fetch(endpoint + name, {
            method: "POST",
            redirect: "error",
            signal: AbortSignal.timeout(15000),
            headers: {
              "content-type": "application/json",
              "x-packaging-client": "stdio",
            },
            body: JSON.stringify(inputSchema.parse(input)),
          });
          if (!response.ok) throw Error();
          const result = await response.json();
          if (
            result.version !== "1" ||
            result.tool !== name ||
            !result.coverage
          )
            throw Error();
          return {
            content: [{ type: "text", text: JSON.stringify(result) }],
            structuredContent: result,
          };
        } catch {
          return {
            isError: true,
            content: [
              {
                type: "text",
                text: "Lookup failed. Retry later or consult the issuer directly. No conclusion can be drawn.",
              },
            ],
          };
        }
      },
    );
  }
  return server;
});
