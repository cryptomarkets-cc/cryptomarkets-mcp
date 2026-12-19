---
name: crypto-exchange-listings
description: Answer questions about what crypto exchanges announced they list, delist or flag (Binance, OKX, Bybit, Coinbase, Upbit and others), which exchanges trade a coin, which coins are under a risk tag such as the Binance Monitoring Tag, and what takes effect when. Uses the free CryptoMarkets API, no key. Use when the user asks about a new listing, a delisting, a delisting warning, a listing calendar or where a coin trades.
---

# Crypto exchange listings and delistings

Read the data from [CryptoMarkets](https://cryptomarkets.cc), which records what exchanges publish on their own
announcement pages. Every endpoint is a plain `GET` that returns JSON and needs no key.

## Pick the endpoint

| Question | Request |
|---|---|
| What did an exchange list or delist lately? | `https://cryptomarkets.cc/v1/listings?exchange=binance&event=delisting&days=7` |
| What was announced about one coin? | `https://cryptomarkets.cc/v1/listings?asset=PEPE` |
| What is still to take effect? | `https://cryptomarkets.cc/v1/listings?upcoming=true` |
| Older than 30 days (back to 2017) | `https://cryptomarkets.cc/v1/listings/history?asset=LUNA` or `?exchange=binance&event=delisting&year=2023` |
| Which exchanges trade a coin? | `https://cryptomarkets.cc/v1/markets/pepe` |
| Which coins are under a risk tag? | `https://cryptomarkets.cc/v1/notices/rosters` |
| Wallet suspensions, upgrades, futures-rule changes | `https://cryptomarkets.cc/v1/notices` |
| New or removed perpetual markets | `https://cryptomarkets.cc/v1/perps?venue=bybit` |
| Counts and medians per exchange | `https://cryptomarkets.cc/v1/exchanges/stats` |

Filters of `/v1/listings`: `exchange` (id such as `binance`, `okx`, `bybit`, `upbit`, `coinbase`), `asset` (ticker),
`event` (`listing`, `delisting`, `warning`), `market` (`spot`, `futures`, `margin`, `convert`, `tradfi` for tokenized stocks and other TradFi products), `days` (1 to 30), `limit`,
`upcoming=true`. The full field reference is at https://cryptomarkets.cc/developers and
https://cryptomarkets.cc/openapi.json.

```bash
curl -s "https://cryptomarkets.cc/v1/listings?exchange=binance&event=delisting&days=7"
```

Any page also exists as Markdown: add `.md` to its path, for example
`https://cryptomarkets.cc/listings/today.md` or `https://cryptomarkets.cc/notices/tags/binance-monitoring-tag.md`.

## Read an item

- `title` is the exchange's own wording. Quote it as it is.
- `publishedAt` is when the exchange published the announcement (UTC). `effectiveAt` is present only when the title
  states when the change takes effect.
- `page` is the announcement's page on CryptoMarkets; `url` is the exchange's own page.
- `assets` and `market` are read from the title by fixed rules and can be wrong: check `url` when it matters.

## Answer rules

- An announcement is not proof that trading has started or stopped. Say "announced", and give the effective time only
  when the item has one.
- Give times in UTC.
- Link each row you use to `page`, and name the exchange's announcement (`url`) as the source.
- Show the credit "Data: CryptoMarkets" linking to https://cryptomarkets.cc where you publish the data.
- Do not forecast prices or tell the user what to buy or sell: the data counts and orders announcements.

## With MCP instead

A client that speaks the Model Context Protocol can use the same data as tools: the remote server at
`https://cryptomarkets.cc/mcp` (Streamable HTTP, no key), or `npx -y cryptomarkets-mcp` for clients that start local
servers.
