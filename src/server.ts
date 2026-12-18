// The stdio server: the same eight tools as https://cryptomarkets.cc/mcp, each call forwarded to it.
//
// The low-level Server is used on purpose: the tool definitions are served exactly as the remote server lists them
// (src/snapshot.ts), which the zod-based McpServer API cannot reproduce byte for byte.
import { createRequire } from "node:module";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { CallToolRequestSchema, ErrorCode, ListToolsRequestSchema, McpError, type CallToolResult, type Tool } from "@modelcontextprotocol/sdk/types.js";
import { SNAPSHOT } from "./snapshot.js";
import { callRemote, DEFAULT_ENDPOINT, RateLimitedError, RemoteRpcError, type UpstreamOptions } from "./upstream.js";

/** After an HTTP 429 without Retry-After: no call for 30 s, doubled with each further 429, at most 15 minutes. */
export const PAUSE_MS = 30_000;
export const MAX_PAUSE_MS = 15 * 60_000;

export const VERSION: string = (createRequire(import.meta.url)("../package.json") as { version: string }).version;

export interface ServerOptions {
  /** The remote MCP endpoint. Default https://cryptomarkets.cc/mcp. */
  endpoint?: string;
  /** Optional free API key for fresher data; without one the answers come from the open data. */
  apiKey?: string;
  timeoutMs?: number;
}

/** Options from the environment: CRYPTOMARKETS_API_KEY, CRYPTOMARKETS_MCP_URL, CRYPTOMARKETS_TIMEOUT_MS. */
export function optionsFromEnv(env: NodeJS.ProcessEnv = process.env): ServerOptions {
  const timeout = Number(env.CRYPTOMARKETS_TIMEOUT_MS);
  return {
    endpoint: env.CRYPTOMARKETS_MCP_URL?.trim() || DEFAULT_ENDPOINT,
    apiKey: env.CRYPTOMARKETS_API_KEY?.trim() || undefined,
    timeoutMs: Number.isFinite(timeout) && timeout > 0 ? timeout : 30_000,
  };
}

export function createServer(options: ServerOptions = {}): Server {
  const upstream: UpstreamOptions = {
    endpoint: options.endpoint ?? DEFAULT_ENDPOINT,
    apiKey: options.apiKey,
    timeoutMs: options.timeoutMs ?? 30_000,
    userAgent: `cryptomarkets-mcp/${VERSION} (+https://github.com/cryptomarkets-cc/cryptomarkets-mcp)`,
  };
  const tools = SNAPSHOT.tools as unknown as Tool[];
  const names = new Set(tools.map((t) => t.name));
  // After a 429 the remote server gets no call before pausedUntil.
  let pausedUntil = 0;
  let strikes = 0;
  const slowDown = (ms: number): CallToolResult => ({
    content: [{ type: "text", text: `CryptoMarkets answered HTTP 429 (too many requests). No call is sent to it for the next ${Math.ceil(ms / 1000)} s; try again after that.` }],
    isError: true,
  });

  const server = new Server(
    { name: "cryptomarkets-mcp", title: "CryptoMarkets", version: VERSION, websiteUrl: "https://cryptomarkets.cc/developers" },
    { capabilities: { tools: { listChanged: false } }, instructions: SNAPSHOT.instructions },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }));

  server.setRequestHandler(CallToolRequestSchema, async (request): Promise<CallToolResult> => {
    const { name } = request.params;
    if (!names.has(name)) throw new McpError(ErrorCode.InvalidParams, `Unknown tool: ${name}. Tools: ${[...names].join(", ")}`);
    const wait = pausedUntil - Date.now();
    if (wait > 0) return slowDown(wait);
    try {
      // The remote server checks the arguments and answers a wrong one with isError and the allowed values.
      const result = (await callRemote("tools/call", { name, arguments: request.params.arguments ?? {} }, upstream)) as CallToolResult;
      strikes = 0;
      return result;
    } catch (e) {
      if (e instanceof RemoteRpcError) throw new McpError(e.code, e.message);
      if (e instanceof RateLimitedError) {
        strikes++;
        const pause = e.retryAfterMs ?? Math.min(PAUSE_MS * 2 ** (strikes - 1), MAX_PAUSE_MS);
        pausedUntil = Date.now() + pause;
        console.error(`cryptomarkets-mcp: ${name}: HTTP 429, no calls for ${Math.ceil(pause / 1000)} s`);
        return slowDown(pause);
      }
      const why = e instanceof Error ? e.message : String(e);
      console.error(`cryptomarkets-mcp: ${name} failed: ${why}`);
      return { content: [{ type: "text", text: `CryptoMarkets could not be reached (${why}). Try again later.` }], isError: true };
    }
  });

  return server;
}
