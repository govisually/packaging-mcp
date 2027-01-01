import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { tools } from "./tools.mjs";
import manifest from "./server.json" with { type: "json" };

test("local client discovers only the six read-only operations", async () => {
  const client = new Client({ name: "packaging-check", version: "1.0.0" });
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [fileURLToPath(new URL("index.mjs", import.meta.url))],
      }),
    );
    const listed = await client.listTools();
    assert.equal(listed.tools.length, 6);
    assert.deepEqual(
      listed.tools.map((t) => t.name).sort(),
      Object.keys(tools).sort(),
    );
    for (const t of listed.tools) {
      assert.ok(t.annotations.readOnlyHint);
      for (const field of ["query", "description"]) {
        const prop = t.inputSchema.properties?.[field];
        if (!prop) continue;
        assert.equal(prop.pattern, undefined);
        assert.ok(tools[t.name][1].safeParse({ [field]: "食品" }).success);
        assert.ok(!tools[t.name][1].safeParse({ [field]: "!" }).success);
      }
      assert.ok(
        !tools[t.name][1].safeParse({ query: "PAP 22", url: "example" })
          .success,
      );
    }
    assert.equal(manifest.remotes[0].url, manifest.websiteUrl + "/mcp");
    if (process.env.LIVE === "1") {
      for (const [name, args] of Object.entries({
        search_packaging_symbols: { query: "PAP 22" },
        identify_mark: { description: "open jar" },
        get_market_regulations: { market: "India", product: "food" },
        compare_markets: { markets: ["India", "Canada"], product: "food" },
        find_artwork: { query: "PEFC" },
        generate_checklist: { market: "Canada", product: "cosmetics" },
      })) {
        const result = await client.callTool({ name, arguments: args });
        assert.ok(!result.isError, name);
        assert.equal(result.structuredContent.tool, name);
        assert.ok(
          ["candidates", "partial"].includes(result.structuredContent.coverage),
        );
      }
    }
  } finally {
    await client.close();
  }
});
