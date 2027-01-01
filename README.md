# GoVisually Packaging MCP

Look up a mark on a pack, follow artwork permission routes or compare label research across destinations. [Try three lookups without installing anything](https://govisually.com/free-tools/packaging-mcp).

## Upgrading from 1.x

Version 2 requires a verified email. Existing hosted connectors set up with no authentication need to reconnect using OAuth. The six operations and JSON API v1 paths remain available. API and local adapter users need to supply a free key.

## Connect an assistant

Use this hosted Streamable HTTP endpoint with OAuth. [Verify your email](https://govisually.com/free-tools/packaging-mcp#access) for a free 90-day key. Enter it only on GoVisually’s connection page. For local stdio, set `GV_PACKAGING_API_KEY` in the connector environment. Never paste a key into chat or commit it to version control.

```text
https://govisually.com/free-tools/packaging-mcp/mcp
```

- In [Claude](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities), open **Customize › Connectors › Add › Custom**, choose Web, enter GoVisually Packaging and paste the endpoint.
- In [ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt), open **Settings › Apps › Create**. Add the endpoint, choose **OAuth** and enable the app for your chat. Availability depends on your account and workspace.
- In VS Code, add this entry to the servers object in `.vscode/mcp.json`, then start the server.

```json
{
  "servers": {
    "govisually-packaging": {
      "type": "http",
      "url": "https://govisually.com/free-tools/packaging-mcp/mcp"
    }
  }
}
```

## Six read-only tools

| Tool | Example input |
| --- | --- |
| `identify_mark` | `{"description":"green dot in a square","market":"India"}` |
| `search_packaging_symbols` | `{"query":"PAP 22","limit":3}` |
| `find_artwork` | `{"query":"PEFC"}` |
| `get_market_regulations` | `{"market":"Australia","product":"food"}` |
| `compare_markets` | `{"markets":["US","Canada"],"product":"food"}` |
| `generate_checklist` | `{"market":"Canada","product":"cosmetics"}` |

Try asking “What does the open jar on my face cream mean? Cite the issuer and review date.” For a comparison, ask “Compare food label references in Canada and the US. Which topics have gaps?”

## Look up codes and saved records

Use `query` for public codes. GHS4, GHS 04 and GHS-04 all resolve to GHS04 (Gas Cylinder). For a saved record, pass only `id` with the returned `recordId` or a legacy key. For example, `{"id":"ghs4"}` retrieves the historical Skull and Crossbones record, GHS06. The response retains `id` for v1 clients. Prefer `recordId` for new integrations. Never infer codes from record keys.

If the result is `needs_clarification`, ask for a single code or scheme. A parent certification with a `variant` still requires the specific claim to be verified. Hazard artwork provenance and the destination's regulatory basis are separate fields.

## Check a retail beverage

Pass known details to `generate_checklist`, `get_market_regulations` or `compare_markets`. For example, a single Australian beer can can be checked with the following input.

```json
{
  "market": "Australia",
  "product": "beverages",
  "subtype": "beer",
  "volumeMl": 375,
  "abvPercent": 4.8,
  "packLevel": "single",
  "salesChannel": "retail",
  "state": "NSW",
  "effectiveDate": "2027-01-01"
}
```

Read `subtypeStatus` and `missingInputs` first. Australia and New Zealand include selected alcohol checks with dated references, conditions and measurement criteria. The capacity refers to the individual unit. Check outer packs separately. Follow `relatedSymbols` for issuer routes. Obtain a print-size proof to verify geometry and colour. Other markets can return broad food sources with no alcohol determination.

## JSON API

[Browse v1 operations, market names and input schemas](https://govisually.com/free-tools/packaging-mcp/api/v1). POST a JSON object to an operation or use GET with individual parameters. Repeat `markets` for a comparison. JSON request bodies are limited to 32 KiB. On HTTP 429, wait for the Retry-After interval.

```sh
curl -fsS https://govisually.com/free-tools/packaging-mcp/api/v1/generate_checklist \
  -H "Authorization: Bearer $GV_PACKAGING_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"market":"Canada","product":"cosmetics"}'
```

For a specific US provision use `get_market_regulations` with `{"market":"US","section":"21 CFR 101.9"}`. This returns the matching indexed section. Confirm the scope and publication date before relying on the result.

HTTP 401 means a valid key is required. If verification is unavailable the server returns 503. To retire a key, send it as the `token` form field in a POST to `https://lead.apps.govisually.co/packaging/revoke`. This also disables associated MCP credentials.

## Interpret the results

- Text descriptions return candidates. No images or files are accepted. Review the mark, product and jurisdiction. Artwork records point to issuers or reference terms. They grant no right to reproduce a symbol.
- `partial` means selected guides were found. `regional_only` means only broader EU sources were found for a member state. `authorities_only` means the directory lists an authority but lacks a matching rule guide. Check each market in a comparison independently.
- `no_match`, `no_coverage`, `coverage_gap` and `unsupported_filter` never imply exemption. Use distinct destinations if you receive `duplicate_markets`.
- `reviewed` is the catalogue review date. `linkStatus` and `linkChecked` describe a separate automated reachability check. A reachable URL can contain stale or superseded guidance. Locate the current publication directly with the issuer if a URL is missing or unverified.
- Review each linked text and any later changes with a qualified specialist before approving artwork. The toolkit provides research leads only.

## Optional local stdio adapter

Use Node.js 22.13 or later. Configure the connector process with GV_PACKAGING_API_KEY using your client’s private environment settings. Clone this repository and run `npm ci --ignore-scripts` followed by `npm test`. Add the following to a client that supports local MCP servers, adjusting the absolute path.

```json
{
  "mcpServers": {
    "govisually-packaging": {
      "command": "node",
      "args": ["/absolute/path/to/packaging-mcp/index.mjs"]
    }
  }
}
```

The local adapter forwards validated tool arguments to the fixed hosted API over HTTPS. It does not load local documents. `LIVE=1 npm test` runs public example requests for all six operations.

## Data handling

GoVisually uses the email address you submit to deliver access. Newsletters are optional. Send only short, non-confidential lookup terms. An assistant may send tool arguments on your behalf. The service counts operations, coverage and recognised categories using a rotating network identifier where available. Tool analytics omit raw arguments. Requests may also appear in ordinary web infrastructure logs. Review your assistant’s privacy settings before connecting.

[Symbol library](https://govisually.com/free-tools/packaging-logos) · [Regulation directory](https://govisually.com/free-tools/packaging-regulations) · [GoVisually](https://govisually.com)
