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
        env: {
          GV_PACKAGING_API_KEY:
            process.env.LIVE === "1"
              ? process.env.GV_PACKAGING_API_KEY || ""
              : "",
        },
        args: [fileURLToPath(new URL("index.mjs", import.meta.url))],
      }),
    );
    assert.equal(client.getServerVersion().version, manifest.version);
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
    if (process.env.LIVE !== "1") {
      const result = await client.callTool({
        name: "find_artwork",
        arguments: { query: "PAP 22" },
      });
      assert.equal(result.isError, true);
      assert.match(result.content[0].text, /Verify your email/);
      assert.equal(result.structuredContent, undefined);
    }
    if (process.env.LIVE === "1") {
      for (const [args, code] of [
        [{ query: "GHS4", market: "EU" }, "GHS04"],
        [{ id: "ghs4" }, "GHS06"],
      ]) {
        const result = await client.callTool({
          name: "find_artwork",
          arguments: args,
        });
        assert.equal(result.structuredContent.results[0].publicCode, code);
      }
      for (const [name, args] of Object.entries({
        search_packaging_symbols: { query: "PAP 22" },
        identify_mark: { description: "open jar" },
        get_market_regulations: { market: "India", product: "food" },
        compare_markets: { markets: ["India", "Canada"], product: "food" },
        find_artwork: { query: "PEFC" },
        generate_checklist: {
          market: "AU",
          product: "beverages",
          subtype: "beer",
          packLevel: "single",
          salesChannel: "retail",
          volumeMl: 375,
          abvPercent: 4.8,
          state: "NSW",
          effectiveDate: "2027-01-01",
        },
      })) {
        const result = await client.callTool({ name, arguments: args });
        assert.ok(!result.isError, name);
        assert.equal(result.structuredContent.tool, name);
        if (name === "generate_checklist")
          assert.equal(
            result.structuredContent.rules.find(
              (x) => x.id === "anz-standard-drinks",
            ).estimate.display,
            "1.4",
          );
        assert.ok(
          ["candidates", "partial"].includes(result.structuredContent.coverage),
        );
      }
    }
  } finally {
    await client.close();
  }
});

test("lookup modes and checklist parameters stay distinct", () => {
  const schema = tools.find_artwork[1];
  assert.ok(schema.safeParse({ id: "ghs4" }).success);
  assert.ok(!schema.safeParse({ id: "ghs4", query: "GHS04" }).success);
  assert.ok(!schema.safeParse({}).success);
  for (const patch of [
    { abvPercent: -1 },
    { volumeMl: 0 },
    { effectiveDate: "2026-02-29" },
  ])
    assert.ok(
      !tools.generate_checklist[1].safeParse({
        market: "AU",
        product: "beer",
        ...patch,
      }).success,
    );
});
