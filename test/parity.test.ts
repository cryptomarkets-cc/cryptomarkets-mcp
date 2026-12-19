// The tools this package serves must be the remote server's tools, field for field: names, titles, descriptions,
// input and output schemas, annotations. When this fails, the remote server changed: run `npm run sync-tools`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SNAPSHOT } from "../src/snapshot.js";
import { INIT, INITIALIZED, rawStdio, RemoteBusy, remoteRpc, SKIP_LIVE } from "./helpers.js";

test("the snapshot and the stdio server list exactly the remote server's tools", { skip: SKIP_LIVE }, async (t) => {
  let remote;
  try {
    remote = await remoteRpc("tools/list");
  } catch (e) {
    if (e instanceof RemoteBusy) return t.skip("the remote server answered HTTP 429");
    throw e;
  }
  assert.equal(remote.tools.length, 10, "the remote server lists 10 tools");
  assert.deepEqual(SNAPSHOT.tools, remote.tools, "src/snapshot.ts is stale: run npm run sync-tools");

  const answers = await rawStdio([INIT, INITIALIZED, { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }]);
  assert.deepEqual(answers.get(2).result.tools, remote.tools, "the stdio server's tools/list differs from the remote one");
});

test("the stdio server passes on the remote server's instructions", async () => {
  const answers = await rawStdio([INIT]);
  const init = answers.get(1).result;
  assert.equal(init.instructions, SNAPSHOT.instructions);
  assert.equal(init.serverInfo.name, "cryptomarkets-mcp");
  assert.deepEqual(init.capabilities.tools, { listChanged: false });
});
