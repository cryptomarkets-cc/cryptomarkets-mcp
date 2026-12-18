// One JSON-RPC call to the remote CryptoMarkets MCP server (Streamable HTTP, stateless: one POST, one JSON answer).

export const DEFAULT_ENDPOINT = "https://cryptomarkets.cc/mcp";

/** A JSON-RPC error the remote server answered with (unknown tool, invalid key ...). */
export class RemoteRpcError extends Error {
  constructor(
    readonly code: number,
    message: string,
  ) {
    super(message);
    this.name = "RemoteRpcError";
  }
}

/** The remote server answered HTTP 429: send nothing before retryAfterMs (when it said) has passed. */
export class RateLimitedError extends Error {
  constructor(readonly retryAfterMs: number | undefined) {
    super("CryptoMarkets answered HTTP 429 (too many requests)");
    this.name = "RateLimitedError";
  }
}

/** A Retry-After header in milliseconds: delta-seconds or an HTTP date; undefined when absent or unreadable. */
export function retryAfterMs(value: string | null, now: number = Date.now()): number | undefined {
  if (!value) return undefined;
  const v = value.trim();
  if (/^\d+$/.test(v)) return Number(v) * 1000;
  if (!/[a-z]/i.test(v)) return undefined; // an HTTP date names its day and month
  const at = Date.parse(v);
  return Number.isNaN(at) ? undefined : Math.max(0, at - now);
}

export interface UpstreamOptions {
  endpoint: string;
  /** Optional free key (https://cryptomarkets.cc/developers#key), sent as Authorization: Bearer. */
  apiKey?: string;
  userAgent: string;
  timeoutMs: number;
}

let nextId = 1;

export async function callRemote(method: string, params: Record<string, unknown>, opts: UpstreamOptions): Promise<Record<string, unknown>> {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    "mcp-protocol-version": "2025-06-18",
    "user-agent": opts.userAgent,
  };
  if (opts.apiKey) headers.authorization = `Bearer ${opts.apiKey}`;
  const id = nextId++;
  const res = await fetch(opts.endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
    signal: AbortSignal.timeout(opts.timeoutMs),
  });
  const text = await res.text();
  if (res.status === 429) throw new RateLimitedError(retryAfterMs(res.headers.get("retry-after")));
  let body: { result?: unknown; error?: { code?: unknown; message?: unknown } } | undefined;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(`HTTP ${res.status} from ${opts.endpoint}, not JSON: ${text.slice(0, 200)}`);
  }
  // A JSON-RPC error comes with HTTP 200 or, for an invalid key, with 401: either way the message says what to do.
  if (body?.error) {
    const code = typeof body.error.code === "number" ? body.error.code : -32603;
    throw new RemoteRpcError(code, String(body.error.message ?? "remote error"));
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${opts.endpoint}`);
  if (!body || typeof body.result !== "object" || body.result === null) throw new Error(`no result from ${opts.endpoint}`);
  return body.result as Record<string, unknown>;
}
