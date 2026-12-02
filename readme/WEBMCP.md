# WebMCP tools

[WebMCP](https://webmachinelearning.github.io/webmcp/) is a proposed web standard that lets a page register tools for an
AI agent running in the reader's browser. In a browser that supports it, every docs page registers four tools. Browsers
without WebMCP support skip registration, and readers see no difference.

| Tool | Registered by | What it does |
| --- | --- | --- |
| `search_temporal_knowledge_sources` | Kapa widget | Searches the Kapa knowledge sources and returns passages, like the [Temporal Docs MCP Server](https://temporal.mcp.kapa.ai) tool of the same name |
| `get_page_markdown` | `src/client/webmcp` | Returns a page's clean Markdown, the current page by default |
| `report_docs_problem` | `src/client/webmcp` | Sends a report to [`/api/feedback`](./FEEDBACK.md) |
| `set_sdk_language` | `src/client/webmcp` | Switches the page's SDK language tabs |

The Kapa tool is turned on with `data-webmcp-enabled` on the widget script in `docusaurus.config.js`. See
[Kapa's WebMCP docs](https://docs.kapa.ai/integrations/website-widget/features/webmcp).

## How the site's tools work

`src/client/webmcp/index.js` is a Docusaurus client module. At page load it looks for `document.modelContext` (or
`navigator.modelContext`, from earlier drafts of the proposal) and calls `registerTool` for each tool. The tools read
`window.location` when they run, so they act on whichever page the reader is on after client-side navigation. Logic
that doesn't touch the DOM is in `src/client/webmcp/lib.js`, tested by `lib.test.js`.

- `get_page_markdown` takes an optional `path`: a docs path, or a `docs.temporal.io` URL. It fetches the page's
  `.md` file from the [Markdown pipeline](./MARKDOWN_PIPELINE.md), which has every SDK tab's content, not only the one
  shown. A missing page returns the `.md` 404 body with its suggested pages, marked as an error.
- `report_docs_problem` takes the same fields as an agent report to `/api/feedback`, fills in `page_url` with the
  current page when the agent doesn't pass one, and sets `src` to `webmcp`. The endpoint validates the fields, and the
  tool passes back its error message on a 400.
- `set_sdk_language` takes an SDK id from `src/constants/sdks.js`. It clicks the matching tab in each tab group on the
  page, matched by tab label, so it works for `SdkTabs` (keyed on `py`, `ts`) and hand-written `Tabs` (keyed on
  `python`, `typescript`). Clicking stores the choice the way a reader's click does. If the page has no tab for that
  SDK, the tool returns the SDKs it does have.

## Measuring use

Feedback reports from these tools have `src: webmcp`. Count them the same way as the other surfaces in
[FEEDBACK.md](./FEEDBACK.md#where-agents-find-it). `get_page_markdown` and `set_sdk_language` aren't logged.

## Testing

```bash
node --test src/client/webmcp/lib.test.js
```

To try the tools in a browser without WebMCP support, define a stub before the page's scripts run, for example with
Playwright's `page.addInitScript`, then call a tool:

```js
await page.addInitScript(() => {
  window.__tools = {};
  // Return a Promise like the real API: the Kapa widget calls .catch() on the result.
  document.modelContext = { registerTool: async (tool) => { window.__tools[tool.name] = tool; } };
});
await page.goto('http://localhost:3001/design-patterns/delayed-start');
await page.evaluate(() => window.__tools.set_sdk_language.execute({ sdk: 'go' }));
```

Run it against `yarn build` and `yarn serve`, not `yarn start`: the `.md` files that `get_page_markdown` fetches are
written only by a build. `yarn serve` has no `/api/feedback`, so intercept that request with `page.route` to see the
body `report_docs_problem` sends.
