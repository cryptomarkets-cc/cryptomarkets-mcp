import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

/** The built server (npm test builds it first). */
export const SERVER_BIN = fileURLToPath(new URL("../../dist/index.js", import.meta.url));
export const REMOTE = process.env.CRYPTOMARKETS_MCP_URL || "https://cryptomarkets.cc/mcp";
export const UA = "cryptomarkets-mcp-tests (+https://github.com/cryptomarkets-cc/cryptomarkets-mcp)";
/** SKIP_LIVE=1 skips the tests that call the live server (for offline work; CI runs them). */
export const SKIP_LIVE = process.env.SKIP_LIVE === "1" ? "SKIP_LIVE=1" : false;

/** The remote server answered HTTP 429: the live tests skip instead of failing during an outage. */
export class RemoteBusy extends Error {}

export async function remoteRpc(method: string, params: Record<string, unknown> = {}): Promise<any> {
  const res = await fetch(REMOTE, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "user-agent": UA },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(30_000),
  });
  if (res.status === 429) throw new RemoteBusy("remote answered HTTP 429");
  if (!res.ok) throw new Error(`remote answered HTTP ${res.status}`);
  const body = (await res.json()) as { result?: unknown; error?: unknown };
  if (body.error) throw new Error(`remote error ${JSON.stringify(body.error)}`);
  return body.result;
}

/** Sends raw JSON-RPC lines to the stdio server and returns the answers (by id) exactly as it wrote them. */
export async function rawStdio(messages: object[], env: NodeJS.ProcessEnv = {}): Promise<Map<number, any>> {
  const child = spawn(process.execPath, [SERVER_BIN], { env: { ...process.env, ...env }, stdio: ["pipe", "pipe", "pipe"] });
  const expected = messages.filter((m) => "id" in m).length;
  const answers = new Map<number, any>();
  let buf = "";
  const done = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout; got ${answers.size}/${expected}`)), 30_000);
    child.stdout.on("data", (chunk: Buffer) => {
      buf += chunk.toString("utf8");
      let nl: number;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        const msg = JSON.parse(line);
        answers.set(msg.id, msg);
        if (answers.size === expected) {
          clearTimeout(timer);
          resolve();
        }
      }
    });
    child.on("error", reject);
  });
  for (const m of messages) child.stdin.write(JSON.stringify(m) + "\n");
  try {
    await done;
  } finally {
    child.kill();
  }
  return answers;
}

export const INIT = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } } };
export const INITIALIZED = { jsonrpc: "2.0", method: "notifications/initialized" };
