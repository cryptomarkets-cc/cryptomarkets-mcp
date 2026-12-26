// The tools this package serves must be the remote server's tools: the same names, titles, annotations, arguments and types. One thing may be
// newer on the server: the exchanges it reads. A new one adds a value to a list and a name to a sentence, and it works at once, because every
// call is passed on; the snapshot takes it with the next release (`npm run sync-tools`). Anything else that differs fails here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SNAPSHOT } from "../src/snapshot.js";
import { INIT, INITIALIZED, rawStdio, RemoteBusy, remoteRpc, SKIP_LIVE } from "./helpers.js";

/** Every list of allowed values in a schema, by its place: "properties.exchange". */
function enums(node: any, path = "", out = new Map<string, unknown[]>()): Map<string, unknown[]> {
  if (Array.isArray(node?.enum)) out.set(path, node.enum);
  if (node && typeof node === "object") for (const [k, v] of Object.entries(node)) if (k !== "enum") enums(v, path ? `${path}.${k}` : k, out);
  return out;
}
/** The tool without the values of its lists and without prose. */
const shape = (tool: any): unknown => JSON.parse(JSON.stringify(tool, (k, v) => (k === "enum" || k === "description" ? undefined : v)));

test("the snapshot has the remote server's tools, and nothing the server does not know", { skip: SKIP_LIVE }, async (t) => {
  let remote;
  try {
    remote = await remoteRpc("tools/list");
  } catch (e) {
    if (e instanceof RemoteBusy) return t.skip("the remote server answered HTTP 429");
    throw e;
  }
  assert.equal(remote.tools.length, 10, "the remote server lists 10 tools");
  assert.deepEqual(SNAPSHOT.tools.map(shape), remote.tools.map(shape), "src/snapshot.ts is stale: run npm run sync-tools");
  for (const [i, tool] of (SNAPSHOT.tools as any[]).entries()) {
    const there = enums(remote.tools[i]);
    for (const [place, values] of enums(tool)) {
      const gone = values.filter((v) => !(there.get(place) ?? []).includes(v));
      assert.deepEqual(gone, [], `${tool.name}: the server no longer knows a value of ${place}`);
      const added = (there.get(place) ?? []).filter((v) => !values.includes(v));
      if (added.length > 0) t.diagnostic(`${tool.name}: ${place} is newer on the server (${added.join(", ")}): npm run sync-tools with the next release`);
    }
  }
});

test("the stdio server lists the snapshot's tools", async () => {
  const answers = await rawStdio([INIT, INITIALIZED, { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }]);
  assert.deepEqual(answers.get(2).result.tools, SNAPSHOT.tools);
});

test("the stdio server passes on the remote server's instructions", async () => {
  const answers = await rawStdio([INIT]);
  const init = answers.get(1).result;
  assert.equal(init.instructions, SNAPSHOT.instructions);
  assert.equal(init.serverInfo.name, "cryptomarkets-mcp");
  assert.deepEqual(init.capabilities.tools, { listChanged: false });
});
