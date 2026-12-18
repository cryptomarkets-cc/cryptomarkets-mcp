# Contributing

Issues and pull requests are welcome.

- Run `npm install` and `npm test` before you open a pull request (`SKIP_LIVE=1 npm test` works offline, CI runs everything).
- The tool definitions are not edited by hand: they come from the remote server (`npm run sync-tools`). A change to a
  tool's name, description or schema belongs to the remote server; open an issue for it.
- Keep the package small: no runtime dependency besides the official MCP SDK.
- Wrong or missing data (an announcement, an exchange) is best reported with the item's `page` link.

By contributing you agree that your contribution is licensed under the MIT License of this repository.
