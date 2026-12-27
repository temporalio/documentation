# WebMCP tools

[WebMCP](https://webmachinelearning.github.io/webmcp/) is a proposed web standard that lets a page register tools for an
AI agent running in the reader's browser. In a browser that supports it, every docs page registers five tools. Browsers
without WebMCP support skip registration, and readers see no difference.

| Tool | Registered by | What it does |
| --- | --- | --- |
| `search_temporal_knowledge_sources` | Kapa widget | Searches the Kapa knowledge sources and returns passages, like the tool of the same name on the [Temporal Docs MCP Server](../docs/with-ai.mdx#temporal-docs-mcp-server) |
| `get_page_markdown` | `src/client/webmcp` | Returns a page's clean Markdown, the current page by default |
| `get_section_pages` | `src/client/webmcp` | Lists the other pages in a page's sidebar section, with descriptions and the previous and next pages |
| `report_docs_problem` | `src/client/webmcp` | Sends a report to [`/api/feedback`](./FEEDBACK.md) |
| `set_sdk_language` | `src/client/webmcp` | Switches the page's SDK language tabs |

The Kapa tool is turned on with `data-webmcp-enabled` in the widget's script attributes in `src/utils/kapa.js`. See
[Kapa's WebMCP docs](https://docs.kapa.ai/integrations/website-widget/features/webmcp). The widget registers the tool
when its script loads, and the script normally loads on the reader's first Ask AI click. So in a browser that supports
WebMCP, `src/client/kapa.js` loads it as soon as the page is idle.

## Writing tool metadata

A tool's name, description, and schema field descriptions describe what the tool does and what it returns. They
don't address the agent: no advice on when to call the tool, which tool to prefer, or what to do with the result.
Security scanners flag metadata that instructs the agent, because it's how a malicious page would steer one. Write
"Returns the page open in the browser," not "Use this to read the current page." Error messages returned by a tool
follow the same rule.

The Kapa tool's description comes from Kapa and does address the agent. Changing it means asking Kapa.

## How the site's tools work

`src/client/webmcp/index.js` is a Docusaurus client module. At page load it looks for `document.modelContext` (or
`navigator.modelContext`, from earlier drafts of the proposal) and calls `registerTool` for each tool. The tools read
`window.location` when they run, so they act on whichever page the reader is on after client-side navigation. Logic
that doesn't touch the DOM is in `src/client/webmcp/lib.js`, tested by `lib.test.js`.

- `get_page_markdown` takes an optional `path`: a docs path, or a `docs.temporal.io` URL. It fetches the page's
  `.md` file from the [Markdown pipeline](./MARKDOWN_PIPELINE.md), which has every SDK tab's content, not only the one
  shown. A missing page returns the `.md` 404 body with its suggested pages, marked as an error.
- `get_section_pages` takes the same optional `path`. It fetches `/sidebar-index.json` once and finds the page in it.
  For a page, it lists the pages in the sidebar category the page belongs to. For a category's overview page, it lists
  that category's pages. Each entry has its title, URL, and `description` frontmatter, and subsections show how many
  pages they hold. The result ends with the previous and next pages in sidebar order. A page that isn't in the sidebar
  gets a one-line answer saying so.
- `report_docs_problem` takes the same fields as an agent report to `/api/feedback`, fills in `page_url` with the
  current page when the agent doesn't pass one, and sets `src` to `webmcp`. The endpoint validates the fields, and the
  tool passes back its error message on a 400.
- `set_sdk_language` takes an SDK id from `src/constants/sdks.js`. It clicks the matching tab in each tab group on the
  page, matched by tab label, so it works for `SdkTabs` (keyed on `py`, `ts`) and hand-written `Tabs` (keyed on
  `python`, `typescript`). Clicking stores the choice the way a reader's click does. If the page has no tab for that
  SDK, the tool returns the SDKs it does have.

### Sidebar index

`plugins/sidebar-index` writes `/sidebar-index.json` at build time. It reads the main docs plugin's loaded content
in `allContentLoaded`, converts the sidebars with Docusaurus's own `toSidebarsProp` (the same data the rendered
sidebar uses), and keeps each page's title, path, and description. Unlisted pages and HTML items are left out. The
file is 190 KB, 37 KB compressed, and is fetched only when the tool runs, so it adds nothing to page loads.

## Measuring use

Each tool call sends a beacon to `/api/webmcp-log` with the tool name, whether the call succeeded, and the page path.
The beacon carries nothing the agent sent or got back. `src/client/webmcp/index.js` wraps `registerTool` before
registering its own tools, so it also counts calls to the Kapa search tool, as long as the Kapa widget registers it
after the module loads. It did in every test so far.

`api/webmcp-log.js` accepts a beacon only for the five known tool names. It writes one JSON line to the runtime
logs (`"event":"webmcp"`) and one record per call to the private Blob store that the `/api/retrieve` log uses,
under `webmcp-log/<day>/`. Read the counts with:

```bash
BLOB_READ_WRITE_TOKEN=... yarn report:webmcp-log --since 2026-12-05
```

The report counts production calls only, unless you pass `--include-preview`. It breaks them down by tool, with
failed calls, by day, and by page.

The endpoint returns 400 for a beacon it rejects and writes a runtime log line (`"event":"webmcp_rejected"`) with the
reason, the tool name it claimed, and the request's `Origin` and `User-Agent` headers. It stores no Blob record for
it. If a rejected tool name comes from a docs page, add it to `KNOWN_TOOLS` in `api/_webmcp-log-lib.js`. Find the lines
in the project's runtime logs by searching for `webmcp_rejected`.

Feedback reports from `report_docs_problem` also have `src: webmcp`, and the `/api/feedback` runtime log line
includes `src`. Count them the same way as the other surfaces in [FEEDBACK.md](./FEEDBACK.md#where-agents-find-it).

## Testing

```bash
node --test src/client/webmcp/lib.test.js plugins/sidebar-index/index.test.js api/_webmcp-log.test.js bin/report-webmcp-log.test.js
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

Run it against `yarn build` and `yarn serve`, not `yarn start`: the `.md` files and `/sidebar-index.json` that the tools
fetch are written only by a build. `yarn serve` has no `/api/feedback`, so intercept that request with `page.route` to see the
body `report_docs_problem` sends. Intercept `/api/webmcp-log` the same way to see the usage beacons.
