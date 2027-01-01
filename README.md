# GoVisually Packaging MCP

Look up a mark on a pack, follow artwork permission routes or compare label research across destinations. [Try three lookups without installing anything](https://govisually.com/free-tools/packaging-mcp).

## Connect an assistant

Use this hosted Streamable HTTP endpoint with no authentication. No local install or API key is needed.

```text
https://govisually.com/free-tools/packaging-mcp/mcp
```

- In [Claude](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities), open **Customize › Connectors › Add › Custom**, choose Web, enter GoVisually Packaging and paste the endpoint.
- In [ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt), open **Settings › Apps › Create**. Add the endpoint, choose **No authentication** and enable the app for your chat. Availability depends on your account and workspace.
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

## JSON API

[Browse v1 operations, market names and input schemas](https://govisually.com/free-tools/packaging-mcp/api/v1). POST a JSON object to an operation or use GET with individual parameters. Repeat `markets` for a comparison. JSON request bodies are limited to 32 KiB. On HTTP 429, wait for the Retry-After interval.

```sh
curl -fsS https://govisually.com/free-tools/packaging-mcp/api/v1/generate_checklist \
  -H 'Content-Type: application/json' \
  -d '{"market":"Canada","product":"cosmetics"}'
```

## Interpret the results

- Text descriptions return candidates. No images or files are accepted. Review the mark, product and jurisdiction. Artwork records point to issuers or reference terms. They grant no right to reproduce a symbol.
- `partial` means selected guides were found. `regional_only` means only broader EU sources were found for a member state. `authorities_only` means the directory lists an authority but lacks a matching rule guide. Check each market in a comparison independently.
- `no_match`, `no_coverage`, `coverage_gap` and `unsupported_filter` never imply exemption. Use distinct destinations if you receive `duplicate_markets`.
- `reviewed` is the catalogue review date. `linkStatus` and `linkChecked` describe a separate automated reachability check. A reachable URL can contain stale or superseded guidance. Locate the current publication directly with the issuer if a URL is missing or unverified.
- Review each linked text and any later changes with a qualified specialist before approving artwork. The toolkit provides research leads only.

## Optional local stdio adapter

Use Node.js 22.13 or later. Clone this repository and run `npm ci --ignore-scripts` followed by `npm test`. Add the following to a client that supports local MCP servers, adjusting the absolute path.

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

Send only short, non-confidential lookup terms. An assistant may send tool arguments on your behalf. The service counts operations, coverage and recognised categories using a rotating network identifier where available. Tool analytics omit raw arguments. Requests may also appear in ordinary web infrastructure logs. Review your assistant’s privacy settings before connecting.

[Symbol library](https://govisually.com/free-tools/packaging-logos) · [Regulation directory](https://govisually.com/free-tools/packaging-regulations) · [GoVisually](https://govisually.com)
