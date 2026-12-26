# Changelog

All notable changes to this package. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
versions follow [Semantic Versioning](https://semver.org/).

## [1.2.4] - 2026-12-26

- Bitrue and Coins.ph in the `exchange` argument of the tools, following the remote server.
- An exchange the server added since the last release no longer fails the daily check: calls are passed on, so it works at once.

## [1.2.3] - 2026-12-25

- Bybit EU in the `exchange` argument of the tools, following the remote server.

## [1.2.2] - 2026-12-25

- WOO X, DigiFinex and Tokocrypto in the `exchange` argument of the tools, and the venues the server reads now, following the remote server.

## [1.2.1] - 2026-12-23

- Six more exchanges in the `exchange` argument of the tools, following the remote server: Bitvavo, Bitfinex, Bitunix, CoinSpot, WazirX and GOPAX.

## [1.2.0] - 2026-12-21

### Changed

- Tool schemas follow the remote server 1.3.0: `crypto_listings`, `exchange_notices` and `coin_events` accept `days` up
  to 365 (a year of announcements); `crypto_listings` history mode now runs to today. Tool names and arguments are
  unchanged.

## [1.1.0] - 2026-12-19

### Added

- Two tools of the remote server: `coin_events` (what the exchanges announced about one coin, in one call) and
  `crypto_calendar` (upcoming dated events).


### Changed

- Releases are published from GitHub Actions with npm trusted publishing: no npm token is stored, and each
  release carries npm provenance. No change to the code.

## [1.0.0] - 2026-12-18

First release of the npm package.

### Added

- Stdio MCP server with the eight tools of `https://cryptomarkets.cc/mcp`: `crypto_listings`, `exchange_announcements`,
  `exchange_notices`, `asset_markets`, `perp_markets`, `exchange_stats`, `glossary_term`, `agent_directory`.
- Tool calls forwarded to the remote server; optional key via `CRYPTOMARKETS_API_KEY`.
- `server.json`, the MCP Registry entry `cc.cryptomarkets/exchange-listings` with the npm package and the remote URL.
- A remote answer of HTTP 429 is honoured: no call is forwarded before its `Retry-After` time (or a growing pause).
- Tests: tool parity with the live server, an end-to-end call through the SDK client, offline forwarding tests.
