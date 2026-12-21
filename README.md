# cryptomarkets-mcp

[![cryptomarkets-mcp MCP server](https://glama.ai/mcp/servers/cryptomarkets-cc/cryptomarkets-mcp/badges/score.svg)](https://glama.ai/mcp/servers/cryptomarkets-cc/cryptomarkets-mcp)
[![Synthfide MCP Transparency Score](https://synthfide.com/mcp/badge/cc.cryptomarkets/exchange-listings.svg)](https://synthfide.com/mcp/s/cc.cryptomarkets/exchange-listings/?from=badge)

A stdio [Model Context Protocol](https://modelcontextprotocol.io) server for crypto exchange listings, delistings,
delisting warnings and other exchange notices, from [CryptoMarkets](https://cryptomarkets.cc). It serves the same ten
read-only tools as the remote server at `https://cryptomarkets.cc/mcp` and forwards every call to it, so MCP clients that
only start local (stdio) servers can use it with one line:

```bash
npx -y cryptomarkets-mcp
```

No key, no sign-up. Node.js 20 or newer. Data: [CryptoMarkets](https://cryptomarkets.cc)
([API docs](https://cryptomarkets.cc/developers)); where you publish it, show the credit line (see [Terms](#terms)).

If your client takes a remote URL, you do not need this package: use `https://cryptomarkets.cc/mcp` directly
([remote setup](#remote-url-no-install)).

## Tools

The definitions (names, titles, descriptions, input and output schemas, annotations) are a snapshot of the remote server's
`tools/list`; a test compares them with the live server field for field.

| Tool | What it answers |
|---|---|
| `crypto_listings` | Listing, delisting and warning notices of the last 30 days, or of up to a year with `days`; with `history` or `year`, the archive back to 2017. Filters: `exchange`, `event`, `market`, `asset`, `upcoming`, `days`, `limit` |
| `exchange_announcements` | The newest official announcements of the exchanges (listings, delistings, maintenance, product notices) |
| `exchange_notices` | Wallet suspensions, network upgrades, futures-rule changes, tokenized-stock actions, risk tags, pre-market and collateral notices, up to a year back |
| `asset_markets` | Which of 12 exchanges' public pair lists have a coin, spot and perpetual |
| `perp_markets` | Perpetual futures markets that appeared on or left the market lists of the venues it reads |
| `exchange_stats` | Notice counts and medians per exchange over the archive |
| `glossary_term` | Terms used in exchange notices (Monitoring Tag, investment warning ...), written from the exchanges' own pages |
| `agent_directory` | Remote MCP servers and keyless REST APIs with crypto data, with the date each last answered |
| `coin_events` | Everything the tracked exchanges announced about one coin in one call: listings and delistings, risk tags now and their changes, other notices, perpetual market changes, the venues that list it, and a factual summary, up to a year back |
| `crypto_calendar` | Upcoming dated events (listings and delistings taking effect, trading ends, dated notices), filterable by `exchange` and `kind` |

Every listing item carries `page` (its page on cryptomarkets.cc) and `url` (the exchange's own announcement).

## Agent skill

For agents that load skills instead of MCP servers, the repository ships one skill that answers the same questions
through the keyless JSON API: [`skills/crypto-exchange-listings`](skills/crypto-exchange-listings/SKILL.md).

```bash
npx skills add cryptomarkets-cc/cryptomarkets-mcp
```

## Setup

Each snippet starts the server with `npx`. The optional key goes in `env` (see [Fresher data](#fresher-data-optional-key)).

### Claude Desktop

`claude_desktop_config.json` (Settings > Developer > Edit Config):

```json
{
  "mcpServers": {
    "cryptomarkets": { "command": "npx", "args": ["-y", "cryptomarkets-mcp"] }
  }
}
```

### Claude Code

```bash
claude mcp add cryptomarkets -- npx -y cryptomarkets-mcp
```

### Cursor

`~/.cursor/mcp.json` (or `.cursor/mcp.json` in a project):

```json
{
  "mcpServers": {
    "cryptomarkets": { "command": "npx", "args": ["-y", "cryptomarkets-mcp"] }
  }
}
```

### VS Code (GitHub Copilot)

`.mcp.json` in the workspace root:

```json
{
  "mcpServers": {
    "cryptomarkets": { "type": "stdio", "command": "npx", "args": ["-y", "cryptomarkets-mcp"] }
  }
}
```

### Cline

`cline_mcp_settings.json` (MCP Servers > Configure):

```json
{
  "mcpServers": {
    "cryptomarkets": { "command": "npx", "args": ["-y", "cryptomarkets-mcp"] }
  }
}
```

### Windsurf

`~/.codeium/windsurf/mcp_config.json` (Cascade > MCP > Open config):

```json
{
  "mcpServers": {
    "cryptomarkets": { "command": "npx", "args": ["-y", "cryptomarkets-mcp"] }
  }
}
```

### Zed

`settings.json`:

```json
{
  "context_servers": {
    "cryptomarkets": { "command": "npx", "args": ["-y", "cryptomarkets-mcp"], "env": {} }
  }
}
```

### Any other stdio client

Command `npx`, arguments `-y cryptomarkets-mcp`. Or install it once (`npm install -g cryptomarkets-mcp`) and use the
command `cryptomarkets-mcp`.

## Remote URL (no install)

`https://cryptomarkets.cc/mcp`, Streamable HTTP, no key, no sign-in.

| Client | Remote setup |
|---|---|
| Claude Code | `claude mcp add --transport http cryptomarkets https://cryptomarkets.cc/mcp` |
| Claude (desktop and web) | Customize > Connectors > Add custom connector, paste the URL |
| Cursor | `{ "mcpServers": { "cryptomarkets": { "url": "https://cryptomarkets.cc/mcp" } } }` |
| VS Code | `{ "mcpServers": { "cryptomarkets": { "type": "http", "url": "https://cryptomarkets.cc/mcp" } } }` |
| Cline | `{ "mcpServers": { "cryptomarkets": { "type": "streamableHttp", "url": "https://cryptomarkets.cc/mcp" } } }` |
| Windsurf | `{ "mcpServers": { "cryptomarkets": { "serverUrl": "https://cryptomarkets.cc/mcp" } } }` |
| Zed | `{ "context_servers": { "cryptomarkets": { "url": "https://cryptomarkets.cc/mcp" } } }` |

More clients: [crypto-listings-api](https://github.com/cryptomarkets-cc/crypto-listings-api#connect-from-your-client).

## Fresher data (optional key)

Without a key the listings come from the open data, rebuilt regularly. A free key
([make one](https://cryptomarkets.cc/developers#key)) returns fresher data. Pass it in the environment; it is sent to
cryptomarkets.cc as `Authorization: Bearer`:

```json
{
  "mcpServers": {
    "cryptomarkets": {
      "command": "npx",
      "args": ["-y", "cryptomarkets-mcp"],
      "env": { "CRYPTOMARKETS_API_KEY": "your key" }
    }
  }
}
```

A key that is not valid is refused (the tool call returns the error); it never falls back to the open data silently.

| Variable | Default | Meaning |
|---|---|---|
| `CRYPTOMARKETS_API_KEY` | none | Optional free key |
| `CRYPTOMARKETS_MCP_URL` | `https://cryptomarkets.cc/mcp` | The remote server calls are forwarded to |
| `CRYPTOMARKETS_TIMEOUT_MS` | `30000` | Timeout of one forwarded call |

## How it works

- `tools/list` answers from `src/snapshot.ts`, the remote server's tool list saved by `npm run sync-tools`.
- `tools/call` is forwarded as one JSON-RPC POST to the remote server; its answer (text, `structuredContent`, `isError`)
  is returned unchanged. A wrong argument is answered by the remote server with the allowed values.
- If cryptomarkets.cc cannot be reached, the call returns `isError: true` with the reason, and the server keeps running.
- If it answers HTTP 429, no call is forwarded until its `Retry-After` time has passed (without one, after a pause that
  grows with each 429); calls in the meantime return `isError: true` at once.

## Terms

Free to use, also commercially, no key, on one condition: where you publish the data, show the visible link credit
"Data: CryptoMarkets" linking to https://cryptomarkets.cc. Every tool answer repeats this in its `terms` field. The
announcements belong to the exchanges; every item links to the original. Full terms: https://cryptomarkets.cc/developers.

## Development

```bash
npm install          # also builds dist/
npm test             # build + tests; two of them call the live server (SKIP_LIVE=1 skips those; an HTTP 429 skips them too)
npm run sync-tools   # refresh src/snapshot.ts from the remote server
```

The tests: the snapshot and the stdio server's `tools/list` equal the live remote `tools/list` (parity), one end-to-end
`crypto_listings` call through the official SDK client over stdio, and offline forwarding tests against a local stand-in.

`server.json` is this server's entry for the [MCP Registry](https://registry.modelcontextprotocol.io)
(`cc.cryptomarkets/exchange-listings`): it lists this npm package and the remote URL.

## Related

- [crypto-listings-api](https://github.com/cryptomarkets-cc/crypto-listings-api): API and MCP documentation, client setup for 40+ clients
- [listing-alerts](https://github.com/cryptomarkets-cc/listing-alerts): new listing and delisting alerts to Telegram, Discord or Slack
- [cryptomarkets-py](https://github.com/cryptomarkets-cc/cryptomarkets-py): Python client and CLI
- API docs: https://cryptomarkets.cc/developers, OpenAPI: https://cryptomarkets.cc/openapi.json

## License

MIT, see [LICENSE](LICENSE). Contact: contact@cryptomarkets.cc
