// One end-to-end call through the official SDK client over stdio, against the live API.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { SERVER_BIN, SKIP_LIVE } from "./helpers.js";

test("crypto_listings through the SDK client, live", { skip: SKIP_LIVE }, async (t) => {
  const transport = new StdioClientTransport({ command: process.execPath, args: [SERVER_BIN], stderr: "pipe" });
  const client = new Client({ name: "cryptomarkets-mcp-e2e", version: "1.0.0" });
  await client.connect(transport);
  try {
    const { tools } = await client.listTools();
    assert.equal(tools.length, 10);
    // listTools first: the SDK client then checks structuredContent against the tool's outputSchema.
    const result = await client.callTool({ name: "crypto_listings", arguments: { limit: 2 } });
    if (result.isError && /HTTP 429/.test(JSON.stringify(result.content))) return t.skip("the remote server answered HTTP 429");
    assert.equal(result.isError, false, JSON.stringify(result.content));
    const data = result.structuredContent as { source: string; terms: string; items: Array<{ page: string; url: string; exchange: string }> };
    assert.equal(data.source, "CryptoMarkets");
    assert.match(data.terms, /Data: CryptoMarkets/);
    assert.ok(data.items.length >= 1 && data.items.length <= 2, `got ${data.items.length} items`);
    for (const item of data.items) {
      assert.match(item.page, /^https:\/\/cryptomarkets\.cc\/listings\/a\//);
      assert.match(item.url, /^https?:\/\//);
    }
    const text = (result.content as Array<{ type: string; text: string }>)[0];
    assert.equal(text.type, "text");
    assert.deepEqual(JSON.parse(text.text), data, "the text block carries the same JSON");
  } finally {
    await client.close();
  }
});
