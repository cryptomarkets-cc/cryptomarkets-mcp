#!/usr/bin/env node
// cryptomarkets-mcp: a stdio MCP server that forwards to https://cryptomarkets.cc/mcp.
// stdout carries the protocol; every log line goes to stderr.
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer, optionsFromEnv, VERSION } from "./server.js";

const arg = process.argv[2];
if (arg === "--version" || arg === "-v") {
  console.log(VERSION);
  process.exit(0);
}
if (arg === "--help" || arg === "-h") {
  console.log(
    [
      `cryptomarkets-mcp ${VERSION}: stdio MCP server for crypto exchange listings, delistings and notices.`,
      "Start it from an MCP client (command: npx, args: [\"-y\", \"cryptomarkets-mcp\"]); it speaks JSON-RPC on stdin/stdout.",
      "Environment: CRYPTOMARKETS_API_KEY (optional free key for fresher data), CRYPTOMARKETS_MCP_URL, CRYPTOMARKETS_TIMEOUT_MS.",
      "Docs: https://cryptomarkets.cc/developers",
    ].join("\n"),
  );
  process.exit(0);
}

const server = createServer(optionsFromEnv());
await server.connect(new StdioServerTransport());
console.error(`cryptomarkets-mcp ${VERSION} running on stdio`);
