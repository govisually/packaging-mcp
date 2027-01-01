import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { tools } from "./tools.mjs";

const endpoint = "https://govisually.com/free-tools/packaging-mcp/api/v1/";
serveStdio(() => {
  const server = new McpServer(
    { name: "govisually-packaging", version: "2.0.0" },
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
        const key = process.env.GV_PACKAGING_API_KEY?.trim();
        const denied = {
          isError: true,
          content: [
            {
              type: "text",
              text: "Verify your email at https://govisually.com/free-tools/packaging-mcp#access and set GV_PACKAGING_API_KEY in the connector environment. Never send keys in chat.",
            },
          ],
        };
        if (!key || !/^gvpk_[\w-]{43}$/.test(key)) return denied;
        try {
          const response = await fetch(endpoint + name, {
            method: "POST",
            redirect: "error",
            signal: AbortSignal.timeout(15000),
            headers: {
              "content-type": "application/json",
              "x-packaging-client": "stdio",
              authorization: "Bearer " + key,
            },
            body: JSON.stringify(inputSchema.parse(input)),
          });
          if (response.status === 401) return denied;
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
