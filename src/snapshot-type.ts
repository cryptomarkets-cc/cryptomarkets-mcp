/** What scripts/sync-tools.mjs saves from the remote server: its instructions and its tools/list, verbatim. */
export interface Snapshot {
  /** The MCP endpoint the snapshot was read from. */
  source: string;
  /** When it was read, ISO 8601 UTC. */
  fetchedAt: string;
  /** serverInfo.version of the remote server at that time. */
  remoteVersion: string | null;
  /** The remote server's instructions (initialize result). */
  instructions: string;
  /** The remote server's tools, exactly as tools/list returned them. */
  tools: Array<{ name: string } & Record<string, unknown>>;
}
