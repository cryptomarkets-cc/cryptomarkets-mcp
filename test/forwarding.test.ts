// Offline: the stdio server against a local stand-in for the remote server.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type IncomingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { retryAfterMs } from "../src/upstream.js";
import { INIT, INITIALIZED, rawStdio, SERVER_BIN } from "./helpers.js";

interface Seen {
  headers: IncomingHttpHeaders;
  body: any;
}

async function standIn(): Promise<{ url: string; seen: Seen[]; close: () => Promise<void> }> {
  const seen: Seen[] = [];
  const server = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      const body = JSON.parse(raw);
      seen.push({ headers: req.headers, body });
      const name = body.params?.name;
      // Two tools stand for a busy remote: HTTP 429 with and without Retry-After, an HTML body as a proxy sends it.
      if (name === "perp_markets" || name === "exchange_announcements") {
        res.writeHead(429, { "content-type": "text/html", ...(name === "perp_markets" ? { "retry-after": "120" } : {}) });
        res.end("<html>too many requests</html>");
        return;
      }
      res.setHeader("content-type", "application/json");
      if (name === "exchange_stats") {
        res.statusCode = 401;
        res.end(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "This API key is not valid." } }));
        return;
      }
      const structured = { source: "CryptoMarkets", echo: body.params.arguments };
      res.end(JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { content: [{ type: "text", text: JSON.stringify(structured) }], structuredContent: structured, isError: false } }));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as AddressInfo;
  return { url: `http://127.0.0.1:${port}/mcp`, seen, close: () => new Promise((r) => server.close(() => r())) };
}

const call = (id: number, name: string, args: object) => ({ jsonrpc: "2.0", id, method: "tools/call", params: { name, arguments: args } });

test("forwards a call unchanged, with the key from CRYPTOMARKETS_API_KEY, and returns the answer as is", async () => {
  const remote = await standIn();
  try {
    const answers = await rawStdio([INIT, INITIALIZED, call(2, "crypto_listings", { exchange: "binance", event: "delisting", limit: 3 })], {
      CRYPTOMARKETS_MCP_URL: remote.url,
      CRYPTOMARKETS_API_KEY: "test-key",
    });
    assert.equal(remote.seen.length, 1);
    assert.equal(remote.seen[0].headers.authorization, "Bearer test-key");
    assert.match(String(remote.seen[0].headers["user-agent"]), /^cryptomarkets-mcp\//);
    assert.equal(remote.seen[0].body.method, "tools/call");
    assert.deepEqual(remote.seen[0].body.params, { name: "crypto_listings", arguments: { exchange: "binance", event: "delisting", limit: 3 } });
    const result = answers.get(2).result;
    assert.equal(result.isError, false);
    assert.deepEqual(result.structuredContent, { source: "CryptoMarkets", echo: { exchange: "binance", event: "delisting", limit: 3 } });
  } finally {
    await remote.close();
  }
});

test("sends no Authorization header without a key", async () => {
  const remote = await standIn();
  try {
    await rawStdio([INIT, INITIALIZED, call(2, "agent_directory", {})], { CRYPTOMARKETS_MCP_URL: remote.url, CRYPTOMARKETS_API_KEY: "" });
    assert.equal(remote.seen[0].headers.authorization, undefined);
  } finally {
    await remote.close();
  }
});

test("a JSON-RPC error of the remote server comes back as the same error", async () => {
  const remote = await standIn();
  try {
    const answers = await rawStdio([INIT, INITIALIZED, call(2, "exchange_stats", {})], { CRYPTOMARKETS_MCP_URL: remote.url });
    assert.equal(answers.get(2).error.code, -32001);
    assert.match(answers.get(2).error.message, /This API key is not valid\./);
  } finally {
    await remote.close();
  }
});

test("an unknown tool is refused locally, without a remote call", async () => {
  const remote = await standIn();
  try {
    const answers = await rawStdio([INIT, INITIALIZED, call(2, "no_such_tool", {})], { CRYPTOMARKETS_MCP_URL: remote.url });
    assert.equal(answers.get(2).error.code, -32602);
    assert.match(answers.get(2).error.message, /Unknown tool: no_such_tool/);
    assert.equal(remote.seen.length, 0);
  } finally {
    await remote.close();
  }
});

test("an unreachable remote is a tool error the model can read, not a crash", async () => {
  const remote = await standIn();
  await remote.close(); // nothing listens on this port any more
  const answers = await rawStdio([INIT, INITIALIZED, call(2, "crypto_listings", {}), { jsonrpc: "2.0", id: 3, method: "ping" }], {
    CRYPTOMARKETS_MCP_URL: remote.url,
    CRYPTOMARKETS_TIMEOUT_MS: "3000",
  });
  const result = answers.get(2).result;
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /could not be reached/);
  assert.deepEqual(answers.get(3).result, {}, "the server still answers after the failure");
});

const firstText = (r: unknown) => (r as { content: Array<{ text: string }> }).content[0]!.text;

for (const [tool, seconds] of [["perp_markets", 120], ["exchange_announcements", 30]] as const) {
  test(`an HTTP 429 ${tool === "perp_markets" ? "with Retry-After" : "without Retry-After"} stops forwarding for ${seconds} s`, async () => {
    const remote = await standIn();
    const client = new Client({ name: "forwarding-test", version: "1.0.0" });
    await client.connect(new StdioClientTransport({ command: process.execPath, args: [SERVER_BIN], env: { CRYPTOMARKETS_MCP_URL: remote.url }, stderr: "pipe" }));
    try {
      const first = await client.callTool({ name: tool, arguments: {} });
      assert.equal(first.isError, true);
      assert.match(firstText(first), new RegExp(`HTTP 429 .* next ${seconds} s`));
      const second = await client.callTool({ name: "crypto_listings", arguments: {} });
      assert.equal(second.isError, true, "answered locally during the pause");
      assert.match(firstText(second), /HTTP 429/);
      assert.equal(remote.seen.length, 1, "nothing forwarded during the pause");
    } finally {
      await client.close();
      await remote.close();
    }
  });
}

test("Retry-After: seconds or an HTTP date; nothing when absent or unreadable", () => {
  const now = Date.parse("2026-12-18T12:00:00Z");
  assert.equal(retryAfterMs("120", now), 120_000);
  assert.equal(retryAfterMs("Fri, 18 Dec 2026 12:05:00 GMT", now), 300_000);
  assert.equal(retryAfterMs("Fri, 18 Dec 2026 11:00:00 GMT", now), 0);
  assert.equal(retryAfterMs(null, now), undefined);
  assert.equal(retryAfterMs("-5", now), undefined);
  assert.equal(retryAfterMs("soon", now), undefined);
});
