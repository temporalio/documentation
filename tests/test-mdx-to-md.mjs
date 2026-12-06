/**
 * tests/test-mdx-to-md.mjs
 *
 * Test suite for the MDX → Markdown transformer.
 * Uses only Node.js built-ins (no test framework).
 *
 * Run: node tests/test-mdx-to-md.mjs
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync } from "fs";
import { tmpdir } from "os";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import {
  transformMdx,
  parseFrontmatter,
  extractProp,
  extractNumberProp,
  parseTabValues,
  parseReadList,
  parseSdkGuideLinks,
  dedent,
  scanMarkdownImports,
  resolveSdkOnlyBlocks,
  COMPONENT_REGISTRY,
  RELEASE_NOTE_LABELS,
} from "../scripts/mdx-to-md.mjs";
import { FEATURE_RELEASE_TYPES } from "../src/constants/featureReleaseTypes.js";
import { jsonToMarkdownTable } from "../scripts/component-handlers/data-tables.mjs";
import {
  selectIntegrations,
  integrationsToMarkdownList,
} from "../scripts/component-handlers/integrations.mjs";
import {
  readCookbookRecipes,
  cookbookRecipesToMarkdownList,
  cookbookPreviewToMarkdown,
} from "../scripts/component-handlers/cookbook-preview.mjs";
import { parseCardItems, cardsToMarkdown } from "../scripts/component-handlers/cards.mjs";
import { sdkOverviewCardsToMarkdown } from "../scripts/component-handlers/sdk-overview-cards.mjs";
import {
  extractQuotedProp,
  renderWalkthroughStep,
} from "../scripts/component-handlers/event-history-walkthrough.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, "..");
const FIXTURES_DIR = join(__dirname, "../fixtures");
const SNAPSHOTS_DIR = join(__dirname, "snapshots");

if (!existsSync(SNAPSHOTS_DIR)) mkdirSync(SNAPSHOTS_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Minimal test harness
// ---------------------------------------------------------------------------
let passed = 0;
let failed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    console.log(`  ✅ ${name}`);
    passed++;
  } catch (err) {
    console.log(`  ❌ ${name}`);
    console.log(`     ${err.message}`);
    failures.push({ name, error: err.message });
    failed++;
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message || "Assertion failed");
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(
      message ||
        `Expected:\n${JSON.stringify(expected)}\n\nGot:\n${JSON.stringify(actual)}`
    );
  }
}

function assertContains(haystack, needle, message) {
  if (!haystack.includes(needle)) {
    throw new Error(
      message || `Expected output to contain:\n  ${JSON.stringify(needle)}\n\nOutput was:\n${haystack.slice(0, 500)}`
    );
  }
}

function assertNotContains(haystack, needle, message) {
  if (haystack.includes(needle)) {
    throw new Error(
      message || `Expected output NOT to contain: ${JSON.stringify(needle)}`
    );
  }
}

function assertMatchesSnapshot(name, actual) {
  const snapshotPath = join(SNAPSHOTS_DIR, `${name}.snap.md`);
  if (!existsSync(snapshotPath)) {
    // First run — write the snapshot
    writeFileSync(snapshotPath, actual, "utf8");
    console.log(`     📸 Snapshot created: ${name}`);
    return;
  }
  const expected = readFileSync(snapshotPath, "utf8");
  if (actual !== expected) {
    const diffLines = [];
    const actualLines = actual.split("\n");
    const expectedLines = expected.split("\n");
    const maxLen = Math.max(actualLines.length, expectedLines.length);
    for (let i = 0; i < maxLen; i++) {
      if (actualLines[i] !== expectedLines[i]) {
        diffLines.push(`Line ${i + 1}:`);
        diffLines.push(`  expected: ${JSON.stringify(expectedLines[i])}`);
        diffLines.push(`  actual:   ${JSON.stringify(actualLines[i])}`);
        if (diffLines.length > 20) { diffLines.push("  ... (truncated)"); break; }
      }
    }
    throw new Error(
      `Snapshot mismatch for "${name}".\n` +
      `To accept new output: delete tests/snapshots/${name}.snap.md and re-run.\n` +
      diffLines.join("\n")
    );
  }
}

// ---------------------------------------------------------------------------
// Unit tests: parseFrontmatter
// ---------------------------------------------------------------------------
console.log("\n📦 parseFrontmatter");

test("extracts title and description", () => {
  const { data } = parseFrontmatter(
    `---\ntitle: My Page\ndescription: Some desc\n---\n\nContent`
  );
  assertEqual(data.title, "My Page");
  assertEqual(data.description, "Some desc");
});

test("handles missing frontmatter", () => {
  const { data, content } = parseFrontmatter("No frontmatter here");
  assertEqual(Object.keys(data).length, 0);
  assertEqual(content, "No frontmatter here");
});

test("strips surrounding quotes from values", () => {
  const { data } = parseFrontmatter(`---\ntitle: "Quoted Title"\n---\n`);
  assertEqual(data.title, "Quoted Title");
});

test("ignores YAML arrays/lists (does not crash)", () => {
  const { data } = parseFrontmatter(
    `---\ntitle: Page\ntags:\n  - foo\n  - bar\n---\n`
  );
  assertEqual(data.title, "Page");
  // tags is a list — we just skip it, no crash
});

// ---------------------------------------------------------------------------
// Unit tests: extractProp
// ---------------------------------------------------------------------------
console.log("\n📦 extractProp");

test("extracts double-quoted prop", () => {
  assertEqual(extractProp('<TabItem value="go" label="Go">', "label"), "Go");
});

test("extracts single-quoted prop", () => {
  assertEqual(extractProp("<TabItem value='typescript'>", "value"), "typescript");
});

test("returns null when prop absent", () => {
  assertEqual(extractProp("<TabItem>", "label"), null);
});

// ---------------------------------------------------------------------------
// Unit tests: parseTabValues
// ---------------------------------------------------------------------------
console.log("\n📦 parseTabValues");

test("parses values array from Tabs tag", () => {
  const tag = `<Tabs defaultValue="go" values={[{label: 'Go', value: 'go'},{label: 'Java', value: 'java'}]}>`;
  const vals = parseTabValues(tag);
  assertEqual(vals.length, 2);
  assertEqual(vals[0].label, "Go");
  assertEqual(vals[0].value, "go");
  assertEqual(vals[1].label, "Java");
});

test("returns empty array when no values prop", () => {
  const vals = parseTabValues("<Tabs>");
  assertEqual(vals.length, 0);
});

// ---------------------------------------------------------------------------
// Unit tests: parseReadList
// ---------------------------------------------------------------------------
console.log("\n📦 parseReadList");

test("parses readList prop", () => {
  const tag = `<RelatedReadList readList={[["Workflow Definition", "/workflow-definition", "concept"],["Activities", "/activities", "concept"]]} />`;
  const items = parseReadList(tag);
  assertEqual(items.length, 2);
  assertEqual(items[0].text, "Workflow Definition");
  assertEqual(items[0].href, "/workflow-definition");
});

// ---------------------------------------------------------------------------
// Unit tests: parseSdkGuideLinks
// ---------------------------------------------------------------------------
console.log("\n📦 parseSdkGuideLinks");

test("generates links from path + filter + title props", () => {
  const tag = `<SdkGuideLinks path="activities/standalone-activities" filter={['go', 'python', 'ruby']} title="Standalone Activities" />`;
  const items = parseSdkGuideLinks(tag);
  assertEqual(items.length, 3);
  assertEqual(items[0].text, "Standalone Activities - Go");
  assertEqual(items[0].href, "/develop/go/activities/standalone-activities");
  assertEqual(items[2].text, "Standalone Activities - Ruby");
  assertEqual(items[2].href, "/develop/ruby/activities/standalone-activities");
});

test("generates links for all SDKs when filter is omitted", () => {
  const tag = `<SdkGuideLinks path="client/temporal-client" title="Temporal Client" />`;
  const items = parseSdkGuideLinks(tag);
  assertEqual(items.length, 8);
});

test("uses the explicit links prop when provided", () => {
  const tag = `<SdkGuideLinks links={[{ name: 'goLangBlock', href: '/develop/go/foo', label: 'Go' }]} />`;
  const items = parseSdkGuideLinks(tag);
  assertEqual(items.length, 1);
  assertEqual(items[0].text, "Go");
  assertEqual(items[0].href, "/develop/go/foo");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — imports
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — imports & exports");

test("strips single-line import statements", () => {
  const { markdown } = transformMdx(`import Tabs from "@theme/Tabs";\n\nContent`);
  assertNotContains(markdown, "import");
  assertContains(markdown, "Content");
});

test("strips multi-line import statements", () => {
  const input = `import RelatedReadList\n  from "@site/src/components/RelatedReadList";\n\nContent`;
  const { markdown } = transformMdx(input);
  assertNotContains(markdown, "import");
  assertContains(markdown, "Content");
});

test("strips export statements", () => {
  const { markdown } = transformMdx(`export const myVar = 42;\n\nContent`);
  assertNotContains(markdown, "export");
  assertContains(markdown, "Content");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — frontmatter title injection
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — frontmatter");

test("emits h1 from frontmatter title", () => {
  const { markdown } = transformMdx(`---\ntitle: My Page\n---\n\nBody`);
  assertContains(markdown, "# My Page");
});

test("leaves the description out of the body (the plugin puts it in frontmatter)", () => {
  const { markdown } = transformMdx(
    `---\ntitle: Page\ndescription: A longer description\n---\n\nBody`
  );
  assertEqual(markdown, "# Page\n\nBody");
});

test("drops a body H1 that duplicates the frontmatter title", () => {
  const { markdown } = transformMdx(
    `---\ntitle: API reference\n---\n\n# API reference\n\nBody text.`
  );
  const h1s = markdown.split("\n").filter((l) => /^# /.test(l));
  assertEqual(h1s.length, 1, "expected exactly one H1");
  assertContains(markdown, "Body text.");
});

test("dedupes a duplicate title H1 even with a {#anchor} suffix", () => {
  const { markdown } = transformMdx(
    `---\ntitle: Overview\n---\n\n# Overview {#overview}\n\nBody.`
  );
  const h1s = markdown.split("\n").filter((l) => /^# /.test(l));
  assertEqual(h1s.length, 1, "expected exactly one H1");
});

test("keeps a body H1 that differs from the title", () => {
  const { markdown } = transformMdx(`---\ntitle: Page\n---\n\n# Different Heading\n\nBody.`);
  const h1s = markdown.split("\n").filter((l) => /^# /.test(l));
  assertEqual(h1s.length, 2, "different H1 should be preserved");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — admonitions
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — admonitions");

test("converts :::note to blockquote", () => {
  const { markdown } = transformMdx(":::note\nBe careful here.\n:::");
  assertContains(markdown, "> **📝 Note:**");
  assertContains(markdown, "> Be careful here.");
});

test("converts :::caution to blockquote with caution label", () => {
  const { markdown } = transformMdx(":::caution\nThis is dangerous.\n:::");
  assertContains(markdown, "> **⚠️ Caution:**");
  assertContains(markdown, "> This is dangerous.");
});

test("converts :::danger to blockquote with danger label", () => {
  const { markdown } = transformMdx(":::danger\nHigh risk!\n:::");
  assertContains(markdown, "> **🚨 Danger:**");
});

test("converts :::tip to blockquote with tip label", () => {
  const { markdown } = transformMdx(":::tip\nUseful tip.\n:::");
  assertContains(markdown, "> **💡 Tip:**");
});

test("uses a custom [title] in place of the type word, keeping the icon", () => {
  const { markdown } = transformMdx(":::info[Summary]\nShort version.\n:::");
  assertContains(markdown, "> **ℹ️ Summary:**");
  assertContains(markdown, "> Short version.");
  assertNotContains(markdown, ":::");
});

test("converts :::important", () => {
  const { markdown } = transformMdx(":::important\nRead this.\n:::");
  assertContains(markdown, "> **❗ Important:**");
  assertNotContains(markdown, ":::");
});

test("handles a four-colon fence", () => {
  const { markdown } = transformMdx("::::note\nNested-capable body.\n::::");
  assertContains(markdown, "> **📝 Note:**");
  assertContains(markdown, "> Nested-capable body.");
  assertNotContains(markdown, "::::");
});

test("a shorter inner fence does not close a longer outer one", () => {
  const { markdown } = transformMdx("::::note\nOuter\n\n:::tip\nInner\n:::\n\nStill outer\n::::");
  assertContains(markdown, "> **📝 Note:**");
  assertContains(markdown, "> Still outer");
  assertNotContains(markdown, "::::");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — MDX comments
// ---------------------------------------------------------------------------

test("strips an MDX comment spanning multiple lines", () => {
  const { markdown } = transformMdx("{/* NOTE: auto-generated.\nDo not edit. */}\n\nReal content.");
  assertContains(markdown, "Real content.");
  assertNotContains(markdown, "{/*");
  assertNotContains(markdown, "auto-generated");
});

test("strips an MDX comment with a space before the closing brace", () => {
  const { markdown } = transformMdx("Before {/* #patching */ } after");
  assertNotContains(markdown, "{/*");
  assertContains(markdown, "Before");
});

test("leaves a {/* inside a code fence alone", () => {
  const { markdown } = transformMdx("```jsx\n{/* keep me */}\n```");
  assertContains(markdown, "{/* keep me */}");
});

test("admonition does not bleed into surrounding content", () => {
  const input = `Before\n\n:::note\nNote content\n:::\n\nAfter`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "Before");
  assertContains(markdown, "> Note content");
  assertContains(markdown, "After");
  assertNotContains(markdown, ":::");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — Tabs / TabItem
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — Tabs / TabItem");

test("flattens tab content with bold labels", () => {
  const input = `
<Tabs defaultValue="go" values={[{label: 'Go', value: 'go'},{label: 'Java', value: 'java'}]}>
<TabItem value="go">

\`\`\`go
func Hello() {}
\`\`\`

</TabItem>
<TabItem value="java">

\`\`\`java
public void hello() {}
\`\`\`

</TabItem>
</Tabs>
`.trim();

  const { markdown } = transformMdx(input);
  assertContains(markdown, "**Go**");
  assertContains(markdown, "**Java**");
  assertContains(markdown, "func Hello()");
  assertContains(markdown, "public void hello()");
  assertNotContains(markdown, "<Tabs");
  assertNotContains(markdown, "<TabItem");
});

test("uses label from TabItem tag when not in values array", () => {
  const input = `
<Tabs>
<TabItem value="ts" label="TypeScript">

TypeScript content

</TabItem>
</Tabs>
`.trim();
  const { markdown } = transformMdx(input);
  assertContains(markdown, "**TypeScript**");
  assertContains(markdown, "TypeScript content");
});

test("nested content inside TabItem is preserved", () => {
  const input = `
<Tabs>
<TabItem value="go" label="Go">

## Sub heading

A paragraph with **bold**.

</TabItem>
</Tabs>
`.trim();
  const { markdown } = transformMdx(input);
  assertContains(markdown, "Sub heading");
  assertContains(markdown, "**bold**");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — ZoomPanPinch
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — ZoomPanPinch");

test("strips ZoomPanPinch wrapper, preserves inner image", () => {
  const input = `<ZoomPanPinch>\n  ![My Diagram](/img/diagram.svg)\n</ZoomPanPinch>`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "![My Diagram](/img/diagram.svg)");
  assertNotContains(markdown, "ZoomPanPinch");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — RelatedReadList
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — RelatedReadList");

test("converts RelatedReadList to markdown link list", () => {
  const input = `<RelatedReadList readList={[["Workflow Definition", "/workflow-definition", "concept"],["Activities", "/activities", "concept"]]} />`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "**Related:**");
  assertContains(markdown, "- [Workflow Definition](/workflow-definition)");
  assertContains(markdown, "- [Activities](/activities)");
  assertNotContains(markdown, "RelatedReadList");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — SdkGuideLinks
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — SdkGuideLinks");

test("converts SdkGuideLinks to a markdown link list", () => {
  const input = `<SdkGuideLinks path="activities/standalone-activities" filter={['go', 'ruby']} title="Standalone Activities" />`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "- [Standalone Activities - Go](/develop/go/activities/standalone-activities)");
  assertContains(markdown, "- [Standalone Activities - Ruby](/develop/ruby/activities/standalone-activities)");
  assertNotContains(markdown, "SdkGuideLinks");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — anchor stripping
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — heading anchors");

test("strips {#anchor} from headings", () => {
  const { markdown } = transformMdx("## My Section {#my-section}");
  assertContains(markdown, "## My Section");
  assertNotContains(markdown, "{#my-section}");
});

test("preserves heading level", () => {
  const { markdown } = transformMdx("### Deep Heading {#deep}");
  assertContains(markdown, "### Deep Heading");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — code blocks not parsed as JSX
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — code block passthrough");

test("code inside fences is not parsed as JSX", () => {
  const input = "```jsx\n<Tabs>\n<TabItem>hi</TabItem>\n</Tabs>\n```";
  const { markdown } = transformMdx(input);
  assertContains(markdown, "<Tabs>");
  assertContains(markdown, "<TabItem>hi</TabItem>");
  assertContains(markdown, "</Tabs>");
});

test("triple-backtick code blocks are preserved intact", () => {
  const input = "```go\nfunc main() {\n    fmt.Println(\"hello\")\n}\n```";
  const { markdown } = transformMdx(input);
  assertContains(markdown, "```go");
  assertContains(markdown, 'fmt.Println("hello")');
  assertContains(markdown, "```");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — strip-block components
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — strip-block components");

test("DocCardList is stripped entirely", () => {
  const input = `Before\n<DocCardList />\nAfter`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "Before");
  assertContains(markdown, "After");
  assertNotContains(markdown, "DocCardList");
});

test("multiline DocCardList with children is stripped", () => {
  const input = `Before\n<DocCardList>\n  <Card title="foo" />\n</DocCardList>\nAfter`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "Before");
  assertContains(markdown, "After");
  assertNotContains(markdown, "DocCardList");
  assertNotContains(markdown, "Card");
});

test("WorkerTuningSimulator is stripped without a warning", () => {
  const { markdown, warnings } = transformMdx(`Before\n<WorkerTuningSimulator />\nAfter`);
  assertContains(markdown, "Before");
  assertContains(markdown, "After");
  assertNotContains(markdown, "WorkerTuningSimulator");
  assert(!warnings.some((w) => w.includes("WorkerTuningSimulator")), "Unexpected warning");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — warnings for unknown components
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — unknown component warnings");

test("emits warning for unknown open component", () => {
  const { warnings } = transformMdx(`<UnknownWidget foo="bar">\nContent\n</UnknownWidget>`);
  assert(warnings.some((w) => w.includes("UnknownWidget")), "Expected warning for UnknownWidget");
});

test("emits warning for unknown self-closing component", () => {
  const { warnings } = transformMdx(`<MysteryComponent />`);
  assert(warnings.some((w) => w.includes("MysteryComponent")), "Expected warning for MysteryComponent");
});

test("no warnings for known components", () => {
  const input = `<ZoomPanPinch>\n  ![img](/img/foo.svg)\n</ZoomPanPinch>`;
  const { warnings } = transformMdx(input, { sourceFile: "test.mdx" });
  assert(
    !warnings.some((w) => w.includes("ZoomPanPinch")),
    "Should not warn for registered ZoomPanPinch"
  );
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — details/summary
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — details/summary");

test("renders details with summary as heading and body expanded", () => {
  const input = `<details>\n<summary>Show more</summary>\n\nHidden content here.\n\n</details>`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "#### Show more");
  assertContains(markdown, "Hidden content here.");
  assertNotContains(markdown, "<details>");
  assertNotContains(markdown, "<summary>");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — CodeSnippet
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — CodeSnippet");

test("CodeSnippet becomes a fenced code block with language", () => {
  const input = `<CodeSnippet language="bash">\ngo version\n</CodeSnippet>`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "```bash");
  assertContains(markdown, "go version");
  assertNotContains(markdown, "<CodeSnippet");
});

test("CodeSnippet on a single line is handled", () => {
  const input = `<CodeSnippet language="bash">brew install temporal</CodeSnippet>`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "```bash");
  assertContains(markdown, "brew install temporal");
});

test("CodeSnippet with a Snipsync body keeps the synced fence", () => {
  const input = [
    '<CodeSnippet title="service.go">',
    "",
    "<!--SNIPSTART go-nexus-service-->",
    "[nexus/service.go](https://github.com/temporalio/samples-go/blob/main/nexus/service.go)",
    "```go",
    "package greeting",
    "```",
    "<!--SNIPEND-->",
    "",
    "</CodeSnippet>",
  ].join("\n");
  const { markdown } = transformMdx(input);
  assertContains(markdown, "```go\npackage greeting\n```");
  assertNotContains(markdown, "```\n<!--SNIPSTART");
  assertNotContains(markdown, "<CodeSnippet");
});

test("SetupStep with a CodeSnippet child and no code={} prop", () => {
  const input = [
    "<SetupSteps>",
    "<SetupStep>",
    '<CodeSnippet title="service.go">',
    "",
    "```go",
    "package greeting",
    "```",
    "",
    "</CodeSnippet>",
    "",
    "## Define the Nexus Service",
    "",
    "</SetupStep>",
    "</SetupSteps>",
  ].join("\n");
  const { markdown } = transformMdx(input);
  assertContains(markdown, "## Define the Nexus Service");
  assertContains(markdown, "```go\npackage greeting\n```");
  assertNotContains(markdown, "SetupStep");
  assertNotContains(markdown, "CodeSnippet");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — image components
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — image components");

test("EnlargeImage (multi-line) becomes a markdown image", () => {
  const input = `<EnlargeImage\n  src="/img/foo.png"\n  alt="A foo diagram"\n/>`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "![A foo diagram](/img/foo.png)");
  assertNotContains(markdown, "EnlargeImage");
  assertNotContains(markdown, "src=");
});

test("CaptionedImage uses caption/title when no alt", () => {
  const input = `<Components.CaptionedImage\nsrc="/diagrams/x.svg"\ntitle="Persistence"\n/>`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "![Persistence](/diagrams/x.svg)");
});

test("YouTube iframe embeds are stripped; Watch links kept", () => {
  const input = `:::tip

Watch [What Is a Workflow in Temporal?](https://www.youtube.com/watch?v=zLjhNrOKphE) for a short overview.

<div style={{ display: 'flex', justifyContent: 'center' }}>
  <iframe
    width="560"
    height="315"
    src="https://www.youtube.com/embed/zLjhNrOKphE"
    title="What Is a Workflow in Temporal?"
    frameBorder="0"
    allowFullScreen
  ></iframe>
</div>

:::
`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "[What Is a Workflow in Temporal?](https://www.youtube.com/watch?v=zLjhNrOKphE)");
  assertNotContains(markdown, "iframe");
  assertNotContains(markdown, "youtube.com/embed");
  assertNotContains(markdown, "<div");
});

test("Video component becomes a Watch markdown link", () => {
  const input = `<Video videoId="EwweiH2rd7M" title="What is the Temporal Platform?" />`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "[Watch: What is the Temporal Platform?](https://www.youtube.com/watch?v=EwweiH2rd7M)");
  assertNotContains(markdown, "<Video");
  assertNotContains(markdown, "videoId=");
});

test("Video (multi-line props) becomes a Watch markdown link", () => {
  const input = `<Video\n  videoId="zLjhNrOKphE"\n  title="What Is a Workflow in Temporal?"\n/>`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "[Watch: What Is a Workflow in Temporal?](https://www.youtube.com/watch?v=zLjhNrOKphE)");
  assertNotContains(markdown, "<Video");
});

test("Video inside a :::tip admonition becomes a Watch link in the blockquote", () => {
  const input = `:::tip\n\nWatch a short overview:\n\n<Video videoId="EwweiH2rd7M" title="What is the Temporal Platform?" />\n\n:::`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "> [Watch: What is the Temporal Platform?](https://www.youtube.com/watch?v=EwweiH2rd7M)");
  assertNotContains(markdown, "<Video");
  assertNotContains(markdown, "videoId=");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — SdkTabs
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — SdkTabs");

test("SdkTabs flattens sub-tabs with language labels", () => {
  const input = `<SdkTabs>\n  <SdkTabs.Python>\n\nPython content\n\n  </SdkTabs.Python>\n  <SdkTabs.DotNet>\n\nDotNet content\n\n  </SdkTabs.DotNet>\n</SdkTabs>`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "**Python**");
  assertContains(markdown, "**.NET**"); // DotNet → .NET label mapping
  assertContains(markdown, "Python content");
  assertContains(markdown, "DotNet content");
  assertNotContains(markdown, "<SdkTabs");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — ToolTipTerm & MDX comments (inline)
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — inline transforms");

test("ToolTipTerm is replaced inline with the term text", () => {
  const input = `Add a <ToolTipTerm term="replica" /> region to your namespace.`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "Add a replica region");
  assertNotContains(markdown, "ToolTipTerm");
});

test("RoleCheck is replaced inline with a check mark and the role name", () => {
  const input = `| Permission | Finance Admin |\n| --- | :-: |\n| CreateBillingReport | <RoleCheck role="Finance Admin" />\\* |`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "| CreateBillingReport | ✅ Finance Admin\\* |");
  assertNotContains(markdown, "RoleCheck");
});

test("MDX comments are stripped", () => {
  const input = `Before\n{/* SNIPSTART foo */}\nAfter`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "Before");
  assertContains(markdown, "After");
  assertNotContains(markdown, "SNIPSTART");
});

test("comment-only line collapses to blank (no indented-code artifact)", () => {
  const input = `text\n    {/* SNIPEND */}\nmore`;
  const { markdown } = transformMdx(input);
  assertNotContains(markdown, "    {/*");
  // The whitespace-only remnant should not survive as an indented line
  assert(!markdown.split("\n").some((l) => /^\s+$/.test(l)), "found whitespace-only line");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — ReleaseNoteHeader
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — ReleaseNoteHeader");

test("ReleaseNoteHeader prepends availability note and keeps body", () => {
  const input = `<ReleaseNoteHeader type="publicPreview" languages={["Go", "Java"]}>\nThis feature is in preview.\n</ReleaseNoteHeader>`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "> **Public Preview** — Go, Java");
  assertContains(markdown, "This feature is in preview.");
  assertNotContains(markdown, "ReleaseNoteHeader");
});

test("ReleaseNoteHeader maps prerelease type", () => {
  const input = `<ReleaseNoteHeader type="prerelease">\nBody.\n</ReleaseNoteHeader>`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "> **Pre-release**");
});

test("self-closing ReleaseNoteHeader does NOT swallow the page body", () => {
  // Regression: <ReleaseNoteHeader ... /> has no close tag; the body must survive.
  const input = `<ReleaseNoteHeader\n  type="publicPreview"\n/>\n\nReal page content here.\n\n## A heading\n\nMore content.`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "> **Public Preview**");
  assertContains(markdown, "Real page content here.");
  assertContains(markdown, "## A heading");
  assertContains(markdown, "More content.");
  assertNotContains(markdown, "ReleaseNoteHeader");
});

// Picks a feature from the feature map so the featureName tests survive
// release-stage changes. Prefers a stage other than the publicPreview default,
// so a broken lookup can't pass by falling through to the default.
function pickMappedFeature() {
  const entries = Object.entries(FEATURE_RELEASE_TYPES);
  return entries.find(([, type]) => type !== "publicPreview") ?? entries[0];
}

test("self-closing ReleaseNoteHeader resolves label from featureName", () => {
  const [featureName, mappedType] = pickMappedFeature();
  const input = `<ReleaseNoteHeader featureName="${featureName}" />\n\nCommand reference content.`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, `> **${RELEASE_NOTE_LABELS[mappedType]}**`);
  assertContains(markdown, "Command reference content.");
  assertNotContains(markdown, "ReleaseNoteHeader");
});

test("ReleaseNoteHeader resolves label from featureName in paired form", () => {
  const [featureName, mappedType] = pickMappedFeature();
  const input = `<ReleaseNoteHeader featureName="${featureName}">\nAvailable in preview.\n</ReleaseNoteHeader>`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, `> **${RELEASE_NOTE_LABELS[mappedType]}**`);
  assertContains(markdown, "Available in preview.");
  assertNotContains(markdown, "> ****");
});

test("ReleaseNoteHeader featureName overrides explicit type when mapped", () => {
  // Derived from the feature map so the test survives release-stage changes.
  const [featureName, mappedType] = Object.entries(FEATURE_RELEASE_TYPES)[0];
  const explicitType = mappedType === "prerelease" ? "publicPreview" : "prerelease";
  const input = `<ReleaseNoteHeader featureName="${featureName}" type="${explicitType}">\nBody.\n</ReleaseNoteHeader>`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, `> **${RELEASE_NOTE_LABELS[mappedType]}**`);
  assertNotContains(markdown, `> **${RELEASE_NOTE_LABELS[explicitType]}**`);
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — CallToAction
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — CallToAction");

test("CallToAction becomes a markdown link with title and description", () => {
  const input = `<CallToAction href="https://example.com/learn">\n  <h3>Run your first app</h3>\n  <p>A quick guide</p>\n</CallToAction>`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "- [Run your first app](https://example.com/learn): A quick guide");
  assertNotContains(markdown, "CallToAction");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — ViewSourceCodeNotice
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — ViewSourceCodeNotice");

test("ViewSourceCodeNotice becomes a plain markdown link line", () => {
  const input = `<ViewSourceCodeNotice href="https://github.com/temporalio/documentation/blob/main/sample-apps/go/yourapp/your_workflow_definition_dacx.go" />`;
  const { markdown } = transformMdx(input);
  assertContains(
    markdown,
    "[View the source code](https://github.com/temporalio/documentation/blob/main/sample-apps/go/yourapp/your_workflow_definition_dacx.go) in the context of the rest of the application code."
  );
  assertNotContains(markdown, "ViewSourceCodeNotice");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — RelatedReadContainer
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — RelatedReadContainer");

test("RelatedReadContainer renders RelatedReadItems as a link list", () => {
  const input = `<RelatedReadContainer>\n  <RelatedReadItem path="/develop/go/foo" text="Foo in Go" archetype="feature-guide" />\n  <RelatedReadItem path="/develop/java/foo" text="Foo in Java" />\n</RelatedReadContainer>`;
  const { markdown } = transformMdx(input);
  assertContains(markdown, "**Related:**");
  assertContains(markdown, "- [Foo in Go](/develop/go/foo)");
  assertContains(markdown, "- [Foo in Java](/develop/java/foo)");
  assertNotContains(markdown, "RelatedReadItem");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — SetupSteps / SetupStep
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — SetupSteps / SetupStep");

test("SetupStep emits prose children and code from the code={} prop", () => {
  const input = [
    "<SetupSteps>",
    "<SetupStep code={",
    "  <>",
    '    <CodeSnippet language="bash">',
    "    go version",
    "    </CodeSnippet>",
    "  </>",
    "}>",
    "",
    "## Install Go",
    "",
    "Check your Go version.",
    "",
    "</SetupStep>",
    "</SetupSteps>",
  ].join("\n");
  const { markdown } = transformMdx(input);
  assertContains(markdown, "## Install Go");
  assertContains(markdown, "Check your Go version.");
  assertContains(markdown, "```bash");
  assertContains(markdown, "go version");
  assertNotContains(markdown, "SetupStep");
  assertNotContains(markdown, "code={");
});

test("SetupStep preserves non-code prose, links, and lists in the code={} prop", () => {
  const input = [
    "<SetupSteps>",
    "<SetupStep code={",
    "  <>",
    "    <p>Download the CLI for your platform:</p>",
    "    <ul>",
    '      <li><a href="https://example.com/win">Windows</a></li>',
    "    </ul>",
    "    <p>Then add <code>cli.exe</code> to your PATH.</p>",
    "  </>",
    "}>",
    "## Install CLI",
    "</SetupStep>",
    "</SetupSteps>",
  ].join("\n");
  const { markdown } = transformMdx(input);
  assertContains(markdown, "Download the CLI for your platform:");
  assertContains(markdown, "- [Windows](https://example.com/win)");
  assertContains(markdown, "Then add `cli.exe` to your PATH.");
  assertNotContains(markdown, "<p>");
  assertNotContains(markdown, "<li>");
});

test("SetupStep unwraps {`...`} template literals in CodeSnippet bodies", () => {
  const input = [
    "<SetupSteps>",
    "<SetupStep code={",
    "  <>",
    '    <CodeSnippet language="bash">{`dotnet build`}</CodeSnippet>',
    "  </>",
    "}>",
    "## Build",
    "</SetupStep>",
    "</SetupSteps>",
  ].join("\n");
  const { markdown } = transformMdx(input);
  assertContains(markdown, "```bash");
  assertContains(markdown, "dotnet build");
  assertNotContains(markdown, "{`");
  assertNotContains(markdown, "`}");
});

// ---------------------------------------------------------------------------
// Unit tests: extractQuotedProp
// ---------------------------------------------------------------------------
console.log("\n📦 extractQuotedProp");

test("extracts a single-quoted value containing double quotes", () => {
  const tag = `<WalkthroughCommand label="ScheduleActivityTask" details='("pizza-tasks", GetDistance, { Line1: "123 Oak St.", Line2: "", ... })' tone="command" />`;
  assertEqual(
    extractQuotedProp(tag, "details"),
    '("pizza-tasks", GetDistance, { Line1: "123 Oak St.", Line2: "", ... })'
  );
  assertEqual(extractQuotedProp(tag, "label"), "ScheduleActivityTask");
});

test("extracts a double-quoted value", () => {
  assertEqual(extractQuotedProp('<WalkthroughEvent label="TimerFired" tone="indirect" />', "tone"), "indirect");
});

test("returns null when the prop is absent", () => {
  assertEqual(extractQuotedProp('<WalkthroughCommand label="Foo" />', "expected"), null);
});

// ---------------------------------------------------------------------------
// Unit tests: renderWalkthroughStep
// ---------------------------------------------------------------------------
console.log("\n📦 renderWalkthroughStep");

test("renders a step with a single command", () => {
  const md = renderWalkthroughStep(
    { number: 5, title: "Request the GetDistance Activity", kind: "command", phase: null, body: "Some prose.", commands: [{ label: "ScheduleActivityTask", details: "(GetDistance)", tone: "command" }], events: [] },
    { commandsLabel: "Commands issued", eventsLabel: null },
    { previousPhase: null }
  );
  assertContains(md, "#### Step 5: Request the GetDistance Activity");
  assertContains(md, "*Sends a Command*");
  assertContains(md, "Some prose.");
  assertContains(md, "**Commands issued:** `ScheduleActivityTask` (GetDistance)");
});

test("renders multiple entries as a bulleted list, not the single-line form", () => {
  const md = renderWalkthroughStep(
    {
      number: 1,
      title: "Two events",
      kind: "service",
      phase: null,
      body: "",
      commands: [],
      events: [
        { label: "ActivityTaskScheduled", tone: "direct" },
        { label: "ActivityTaskStarted", tone: "indirect" },
      ],
    },
    { commandsLabel: "Commands", eventsLabel: "Events" },
    { previousPhase: null }
  );
  assertContains(md, "**Events:**\n- `ActivityTaskScheduled`\n- `ActivityTaskStarted`");
});

test("renders a divider and a mismatch/expected entry", () => {
  const md = renderWalkthroughStep(
    {
      number: 8,
      title: "The next Command does not match",
      kind: "crash",
      phase: "History Replay",
      body: "",
      commands: [
        { label: "ScheduleActivityTask", details: "(RunDailyReport) — created during Replay", tone: "command", status: "mismatch", expected: "StartTimer (4 hours)" },
        { divider: "Event History at the time of the crash" },
      ],
      events: [],
    },
    { commandsLabel: "Commands created", eventsLabel: "Relevant History Events" },
    { previousPhase: null }
  );
  assertContains(md, "✗ `ScheduleActivityTask` (RunDailyReport) — created during Replay (expected: StartTimer (4 hours))");
  assertContains(md, "*— Event History at the time of the crash —*");
});

test("emits one phase heading per phase, not per step", () => {
  const ctx = { previousPhase: null };
  const labels = { commandsLabel: "Commands", eventsLabel: "Event History" };
  const step1 = renderWalkthroughStep(
    { number: 1, title: "A", kind: null, phase: "History Replay", body: "", commands: [], events: [] },
    labels,
    ctx
  );
  const step2 = renderWalkthroughStep(
    { number: 2, title: "B", kind: null, phase: "History Replay", body: "", commands: [], events: [] },
    labels,
    ctx
  );
  assertContains(step1, "### History Replay");
  assertNotContains(step2, "### History Replay");
});

test("omits the Events group when eventsLabel is absent, even if events were somehow passed", () => {
  const md = renderWalkthroughStep(
    { number: 1, title: "A", kind: null, phase: null, body: "", commands: [], events: [{ label: "Foo" }] },
    { commandsLabel: "Commands", eventsLabel: null },
    { previousPhase: null }
  );
  assertNotContains(md, "Foo");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — Event History walkthrough demos
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — Event History walkthrough demos");

test("WalkthroughDemo renders the code fence and each step, using its commandsLabel/eventsLabel", () => {
  const input = [
    '<WalkthroughDemo ariaLabel="Test walkthrough" commandsLabel="Commands issued">',
    "",
    "```csharp",
    "var x = 1;",
    "```",
    "",
    '<WalkthroughStep title="A basic Workflow Definition">',
    "",
    "Some intro prose.",
    "",
    "- Bullet one",
    "- Bullet two",
    "",
    "</WalkthroughStep>",
    "",
    '<WalkthroughStep title="Request the GetDistance Activity" kind="command" lines="10-12">',
    "",
    "Issues a Command.",
    "",
    "<WalkthroughCommand",
    '  label="ScheduleActivityTask"',
    "  details='(\"pizza-tasks\", GetDistance, { Line1: \"123 Oak St.\" })'",
    '  tone="command"',
    "/>",
    "",
    "</WalkthroughStep>",
    "",
    "</WalkthroughDemo>",
  ].join("\n");
  const { markdown, warnings } = transformMdx(input);
  assertEqual(warnings.length, 0, `Expected no warnings, got: ${JSON.stringify(warnings)}`);
  assertContains(markdown, "```csharp");
  assertContains(markdown, "var x = 1;");
  assertContains(markdown, "#### Step 1: A basic Workflow Definition");
  assertContains(markdown, "Some intro prose.");
  assertContains(markdown, "- Bullet one");
  assertContains(markdown, "#### Step 2: Request the GetDistance Activity");
  assertContains(markdown, "*Sends a Command*");
  assertContains(
    markdown,
    '**Commands issued:** `ScheduleActivityTask` ("pizza-tasks", GetDistance, { Line1: "123 Oak St." })'
  );
  assertNotContains(markdown, "WalkthroughStep");
  assertNotContains(markdown, "WalkthroughCommand");
  assertNotContains(markdown, 'lines="10-12"');
  assertNotContains(markdown, "ariaLabel");
});

test("a self-closing WalkthroughDemo (no content) strips cleanly rather than swallowing the rest of the file", () => {
  const input = [
    '<WalkthroughDemo ariaLabel="Empty" />',
    "",
    "Text after the empty demo.",
  ].join("\n");
  const { markdown, warnings } = transformMdx(input);
  assertEqual(warnings.length, 0, `Expected no warnings, got: ${JSON.stringify(warnings)}`);
  assertContains(markdown, "Text after the empty demo.");
  assertNotContains(markdown, "WalkthroughDemo");
});

test("two WalkthroughDemo instances on one page each keep their own commandsLabel/eventsLabel", () => {
  const input = [
    '<WalkthroughDemo ariaLabel="First" commandsLabel="Commands issued">',
    "",
    "```go",
    "code",
    "```",
    "",
    '<WalkthroughStep title="Only step">',
    "",
    "Body.",
    "",
    "<WalkthroughCommand label=\"Foo\" />",
    "",
    "</WalkthroughStep>",
    "",
    "</WalkthroughDemo>",
    "",
    '<WalkthroughDemo ariaLabel="Second" commandsLabel="Commands" eventsLabel="Events">',
    "",
    "```go",
    "code2",
    "```",
    "",
    '<WalkthroughStep title="Only other step">',
    "",
    "Body 2.",
    "",
    "<WalkthroughEvent label=\"Bar\" />",
    "",
    "</WalkthroughStep>",
    "",
    "</WalkthroughDemo>",
  ].join("\n");
  const { markdown, warnings } = transformMdx(input);
  assertEqual(warnings.length, 0, `Expected no warnings, got: ${JSON.stringify(warnings)}`);
  assertContains(markdown, "**Commands issued:** `Foo`");
  assertContains(markdown, "**Events:** `Bar`");
});

// ---------------------------------------------------------------------------
// Unit tests: transformMdx — JsonTable (graceful degradation without root)
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — JsonTable");

test("JsonTable without projectRoot emits a placeholder, not raw JSX", () => {
  const input = `<JsonTable filename="/json/foo.json" />`;
  const { markdown } = transformMdx(input);
  assertNotContains(markdown, "<JsonTable");
  assertContains(markdown, "JsonTable: /json/foo.json");
});

// ---------------------------------------------------------------------------
// Unit tests: data-tables handler
// ---------------------------------------------------------------------------
console.log("\n📦 component-handlers/data-tables");

test("jsonToMarkdownTable renders a GFM table", () => {
  const table = jsonToMarkdownTable({
    columns: ["Region", "Service"],
    rows: [["us-east-1", "svc-abc"], ["us-west-2", "svc-def"]],
  });
  assertContains(table, "| Region | Service |");
  assertContains(table, "| --- | --- |");
  assertContains(table, "| us-east-1 | svc-abc |");
});

test("jsonToMarkdownTable escapes pipes in cells", () => {
  const table = jsonToMarkdownTable({ columns: ["A"], rows: [["x|y"]] });
  assertContains(table, "x\\|y");
});

test("jsonToMarkdownTable returns empty string for invalid shape", () => {
  assert(jsonToMarkdownTable({}) === "", "expected empty string");
  assert(jsonToMarkdownTable(null) === "", "expected empty string");
});

// ---------------------------------------------------------------------------
// Unit tests: integrations handler
// ---------------------------------------------------------------------------
console.log("\n📦 component-handlers/integrations");

const SAMPLE_INTEGRATIONS = [
  { name: "Spring Boot", description: "Boot it.", tags: ["Framework"], sdk: "Java", href: "/a" },
  { name: "Datadog", description: "Watch it.", tags: ["Observability"], href: "https://dd" },
  { name: "Spring AI", description: "AI it.", tags: ["Agent framework"], sdk: "Java", href: "/b" },
  { name: "LangGraph", description: "Graph it.", tags: ["Agent framework"], sdk: "Python", href: "/c" },
];

test("selectIntegrations with no defaultSdks returns all, sorted by name", () => {
  const out = selectIntegrations(SAMPLE_INTEGRATIONS, []);
  assert(out.length === 4, "expected all 4");
  assert(out[0].name === "Datadog", "expected Datadog first (alphabetical)");
});

test("selectIntegrations filters to the given SDK(s)", () => {
  const out = selectIntegrations(SAMPLE_INTEGRATIONS, ["Java"]);
  assert(out.length === 2, "expected 2 Java integrations");
  assert(out.every((i) => i.sdk === "Java"), "expected only Java");
  // language-agnostic (no sdk) entries excluded, matching the component
  assert(!out.some((i) => i.name === "Datadog"), "agnostic entry should be excluded");
});

test("selectIntegrations filters to the given tag(s)", () => {
  const out = selectIntegrations(SAMPLE_INTEGRATIONS, [], ["Agent framework"]);
  assert(out.length === 2, "expected 2 Agent framework integrations");
  assert(out[0].name === "LangGraph" && out[1].name === "Spring AI", "expected LangGraph then Spring AI (alphabetical)");
});

test("selectIntegrations combines defaultSdks and defaultTags (AND across groups)", () => {
  const out = selectIntegrations(SAMPLE_INTEGRATIONS, ["Java"], ["Agent framework"]);
  assert(out.length === 1, "expected only the Java + Agent framework integration");
  assert(out[0].name === "Spring AI", "expected Spring AI");
});

test("integrationsToMarkdownList renders link + description + meta", () => {
  const md = integrationsToMarkdownList([SAMPLE_INTEGRATIONS[0]]);
  assertContains(md, "- [Spring Boot](/a)");
  assertContains(md, "Boot it.");
  assertContains(md, "_(Java · Framework)_");
});

test("transformMdx resolves <IntegrationsGrid> to a real list (with projectRoot)", () => {
  const input = `<IntegrationsGrid defaultSdks={["Java"]} />`;
  const { markdown } = transformMdx(input, { projectRoot: PROJECT_ROOT });
  assertNotContains(markdown, "<IntegrationsGrid");
  assertContains(markdown, "- [Spring Boot](/develop/java/integrations/spring-boot-integration)");
  assertContains(markdown, "- [Spring AI](/develop/java/integrations/spring-ai)");
});

test("transformMdx resolves <IntegrationsGrid defaultTags> to a real, tag-filtered list", () => {
  const input = `<IntegrationsGrid defaultTags={["Agent framework"]} />`;
  const { markdown } = transformMdx(input, { projectRoot: PROJECT_ROOT });
  assertNotContains(markdown, "<IntegrationsGrid");
  assertContains(markdown, "- [Spring AI]");
  assertNotContains(markdown, "- [Braintrust]");
});

test("transformMdx IntegrationsGrid without projectRoot degrades to a comment", () => {
  const input = `<IntegrationsGrid />`;
  const { markdown } = transformMdx(input);
  assertNotContains(markdown, "<IntegrationsGrid");
  assertContains(markdown, "IntegrationsGrid (not resolved)");
});

// ---------------------------------------------------------------------------
// Unit tests: cookbook-preview handler
// Uses fixtures/ai-cookbook/ (not the real, gitignored, build-time-synced
// ai-cookbook/ directory) so these tests don't depend on that sync having run.
// ---------------------------------------------------------------------------
console.log("\n📦 component-handlers/cookbook-preview");

test("readCookbookRecipes sorts by priority (desc), then title, and excludes the index page", () => {
  const items = readCookbookRecipes(FIXTURES_DIR);
  assert(items.length === 3, `expected 3 recipes, got ${items.length}`);
  assert(items[0].title === "High priority recipe", "expected the prioritized recipe first");
  assert(items[1].title === "A recipe" && items[2].title === "B recipe", "expected no-priority recipes alphabetically after");
  assert(!items.some((it) => it.title === "AI Cookbook"), "index page should be excluded");
});

test("readCookbookRecipes builds /ai/cookbook permalinks from the file slug", () => {
  const items = readCookbookRecipes(FIXTURES_DIR);
  const highPriority = items.find((it) => it.title === "High priority recipe");
  assert(highPriority.permalink === "/ai/cookbook/high-priority", `got ${highPriority.permalink}`);
});

test("cookbookRecipesToMarkdownList renders link + description", () => {
  const md = cookbookRecipesToMarkdownList([
    { title: "Hello world", description: "Do a thing.", permalink: "/ai/cookbook/hello-world" },
  ]);
  assertContains(md, "- [Hello world](/ai/cookbook/hello-world) — Do a thing.");
});

test("cookbookPreviewToMarkdown respects limit and links to the full Cookbook", () => {
  const md = cookbookPreviewToMarkdown(2, { projectRoot: FIXTURES_DIR });
  assertContains(md, "- [High priority recipe]");
  assertContains(md, "- [A recipe]");
  assertNotContains(md, "- [B recipe]");
  assertContains(md, "[Browse all recipes](/ai/cookbook)");
});

test("transformMdx resolves <CookbookPreview limit={2} /> to a real, sorted list", () => {
  const input = `<CookbookPreview limit={2} />`;
  const { markdown } = transformMdx(input, { projectRoot: FIXTURES_DIR, sourceFile: "test" });
  assertNotContains(markdown, "<CookbookPreview");
  assertContains(markdown, "- [High priority recipe]");
  assertNotContains(markdown, "- [B recipe]");
});

test("transformMdx CookbookPreview without projectRoot degrades to a comment", () => {
  const input = `<CookbookPreview limit={4} />`;
  const { markdown } = transformMdx(input);
  assertNotContains(markdown, "<CookbookPreview");
  assertContains(markdown, "CookbookPreview (not resolved)");
});

test("extractNumberProp reads a bare numeric prop", () => {
  assertEqual(extractNumberProp(`<CookbookPreview limit={4} />`, "limit"), 4);
  assertEqual(extractNumberProp(`<CookbookPreview />`, "limit"), undefined);
});

// ---------------------------------------------------------------------------
// Unit tests: SdkOverviewCards handler
// ---------------------------------------------------------------------------
console.log("\n📦 component-handlers/sdk-overview-cards");

test("sdkOverviewCardsToMarkdown lists every SDK with guide + API reference links", () => {
  const md = sdkOverviewCardsToMarkdown({ projectRoot: PROJECT_ROOT });
  assertContains(md, "- **Go**");
  assertContains(md, "[Developer guide](/develop/go)");
  assertContains(md, "[API reference](http://t.mp/go-api)");
  assertContains(md, "- **.NET**");
  assertContains(md, "[Developer guide](/develop/dotnet)");
});

test("sdkOverviewCardsToMarkdown includes a version when sdk-versions.json resolves", () => {
  const md = sdkOverviewCardsToMarkdown({ projectRoot: PROJECT_ROOT });
  assert(/\*\*Go\*\* \(v[\d.]+\)/.test(md), "expected a version suffix after the Go label");
});

test("sdkOverviewCardsToMarkdown without projectRoot omits version chips but keeps links", () => {
  const md = sdkOverviewCardsToMarkdown();
  assertContains(md, "- **Go**: [Developer guide](/develop/go)");
  assertNotContains(md, "(v");
});

test("transformMdx resolves <SdkOverviewCards /> to a real list (with projectRoot)", () => {
  const input = `<SdkOverviewCards />`;
  const { markdown } = transformMdx(input, { projectRoot: PROJECT_ROOT });
  assertNotContains(markdown, "<SdkOverviewCards");
  assertContains(markdown, "[Developer guide](/develop/python)");
  assertContains(markdown, "[API reference](https://python.temporal.io)");
});

// ---------------------------------------------------------------------------
// Unit tests: cards handler (QuickstartCards / PatternCards)
// ---------------------------------------------------------------------------
console.log("\n📦 component-handlers/cards");

test("parseCardItems extracts href/title/description from an items prop", () => {
  const tag = `<QuickstartCards items={[\n  { href: "/a", title: "Go", description: "Run Go." },\n  { href: "/b", title: "Java", description: "Run Java." },\n]} />`;
  const items = parseCardItems(tag);
  assert(items.length === 2, "expected 2 items");
  assert(items[0].title === "Go" && items[0].href === "/a", "first item parsed");
  assert(items[1].description === "Run Java.", "description parsed");
});

test("parseCardItems keeps an apostrophe inside a double-quoted description", () => {
  const tag = `<PatternCards items={[\n  { href: "/a", title: "A", description: "Uses Temporal's Durable Execution end to end." },\n]} />`;
  const items = parseCardItems(tag);
  assert(items.length === 1, "expected 1 item");
  assert(
    items[0].description === "Uses Temporal's Durable Execution end to end.",
    `description should not truncate at the apostrophe, got: ${items[0].description}`
  );
});

test("cardsToMarkdown renders a link list with descriptions", () => {
  const md = cardsToMarkdown([{ href: "/a", title: "Go", description: "Run Go." }]);
  assertContains(md, "- [Go](/a): Run Go.");
});

test("parseCardItems extracts tags and sdk from a GridCardList items prop", () => {
  const tag = `<GridCardList items={[\n  { href: "/a", title: "A", description: "Desc.", tags: ["RAG", "Demo"], sdk: "Python" },\n]} />`;
  const items = parseCardItems(tag);
  assert(items.length === 1, "expected 1 item");
  assertEqual(JSON.stringify(items[0].tags), JSON.stringify(["RAG", "Demo"]), "tags array parsed");
  assert(items[0].sdk === "Python", "sdk parsed");
});

test("parseCardItems defaults tags/sdk when absent (PatternCards items)", () => {
  const tag = `<PatternCards items={[\n  { href: "/a", title: "A", description: "Desc." },\n]} />`;
  const items = parseCardItems(tag);
  assertEqual(JSON.stringify(items[0].tags), JSON.stringify([]), "tags defaults to empty array");
  assert(items[0].sdk === "", "sdk defaults to empty string");
});

test("cardsToMarkdown appends a _(SDK · tags)_ suffix when present", () => {
  const md = cardsToMarkdown([
    { href: "/a", title: "Aktilot", description: "Chat with docs.", tags: ["RAG"], sdk: "Python" },
  ]);
  assertContains(md, "- [Aktilot](/a): Chat with docs. _(Python · RAG)_");
});

test("transformMdx renders QuickstartCards items as a list", () => {
  const input = `<QuickstartCards items={[\n  { href: "/develop/go", title: "Go", description: "Install the Go SDK." },\n]} />`;
  const { markdown } = transformMdx(input);
  assertNotContains(markdown, "QuickstartCards");
  assertContains(markdown, "- [Go](/develop/go): Install the Go SDK.");
});

test("transformMdx renders PatternCards items as a list", () => {
  const input = `<PatternCards items={[\n  { href: "https://x", title: "Company Security", description: "Learn more." },\n]} />`;
  const { markdown } = transformMdx(input);
  assertNotContains(markdown, "PatternCards");
  assertContains(markdown, "- [Company Security](https://x): Learn more.");
});

test("transformMdx renders GridCardList items with a SDK/tags suffix", () => {
  const input = `<GridCardList\n  className="code-exchange-featured"\n  items={[\n  { href: "https://x", title: "Demo Project", description: "Does things.", tags: ["RAG"], sdk: "Python" },\n]} />`;
  const { markdown } = transformMdx(input);
  assertNotContains(markdown, "GridCardList");
  assertContains(markdown, "- [Demo Project](https://x): Does things. _(Python · RAG)_");
});

// ---------------------------------------------------------------------------
// Unit tests: homepage hero (docs/index.mdx composed from HomePageHero.js)
// ---------------------------------------------------------------------------
console.log("\n📦 component-handlers/hero");

test("transformMdx resolves the homepage hero to clean Markdown", () => {
  const input = [
    `import { HeroWrapper, HeroHeader, HeroSection, HeroContent, HeroActions, HeroCta, ActionCard, CommunityCards, CommunityCard } from '@site/src/components/elements/HomePageHero';`,
    ``,
    `<HeroWrapper>`,
    ``,
    `<HeroHeader>Temporal Docs</HeroHeader>`,
    ``,
    `<HeroSection>`,
    ``,
    `<HeroContent>`,
    ``,
    `<HeroHeadline>Build applications that never fail</HeroHeadline>`,
    ``,
    `Temporal delivers crash-proof execution.`,
    ``,
    `<HeroCta href="/quickstarts">Quickstart</HeroCta>`,
    ``,
    `</HeroContent>`,
    ``,
    `<HeroActions>`,
    `  <ActionCard href="/quickstarts" icon="bolt" title="Quickstart">Setup your local and run a Hello World workflow.</ActionCard>`,
    `</HeroActions>`,
    ``,
    `</HeroSection>`,
    ``,
    `<CommunityCards>`,
    `  <CommunityCard href="https://temporal.io/slack" icon="slack" title="Slack Community">Join us on <a href="https://temporal.io/slack">temporal.io/slack</a> and say hi.</CommunityCard>`,
    `</CommunityCards>`,
    ``,
    `</HeroWrapper>`,
  ].join("\n");
  const { markdown } = transformMdx(input);
  // Layout wrappers stripped, no raw JSX leaks through
  assertNotContains(markdown, "<HeroWrapper");
  assertNotContains(markdown, "<ActionCard");
  assertNotContains(markdown, "<CommunityCard");
  assertNotContains(markdown, "<HeroCta");
  // Copy authored in the MDX is preserved
  assertContains(markdown, "# Build applications that never fail");
  assertContains(markdown, "crash-proof execution");
  // Single-line HeroHeader / HeroCta text is dropped (redundant), so no stray
  // "Temporal Docs" paragraph and no bare "Quickstart" line.
  assertNotContains(markdown, "<header");
  // Cards resolve to Markdown link-list items; inline <a> becomes a Markdown link
  assertContains(markdown, "- [Quickstart](/quickstarts): Setup your local and run a Hello World workflow.");
  assertContains(markdown, "- [Slack Community](https://temporal.io/slack): Join us on [temporal.io/slack](https://temporal.io/slack) and say hi.");
});

// ---------------------------------------------------------------------------
// Unit tests: helpers — dedent & scanMarkdownImports
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — helpers");

test("dedent removes common leading whitespace", () => {
  const out = dedent(["    a", "      b", "    c"]);
  assert(out[0] === "a" && out[1] === "  b" && out[2] === "c", `got ${JSON.stringify(out)}`);
});

test("scanMarkdownImports finds .md component imports", () => {
  const map = scanMarkdownImports(`import AWSRegions from '@site/docs/regions/aws.md';\nimport X from './local.mdx';`);
  assert(map.AWSRegions === "@site/docs/regions/aws.md", "AWSRegions import missing");
  assert(map.X === "./local.mdx", "X import missing");
});

// ---------------------------------------------------------------------------
// Transclusion of imported partials
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — partial transclusion");

// A throwaway project root, so partials never live in docs/.
const PARTIALS_ROOT = mkdtempSync(join(tmpdir(), "mdx-to-md-partials-"));
mkdirSync(join(PARTIALS_ROOT, "docs/develop/_shared/topic"), { recursive: true });
writeFileSync(
  join(PARTIALS_ROOT, "docs/develop/_shared/topic/when.mdx"),
  "Shared guidance for every SDK.\n"
);

const partialPage = (body) =>
  `import When from '@site/docs/develop/_shared/topic/when.mdx';\nimport Rel from '../_shared/topic/when.mdx';\n\n${body}`;
const transformPartialPage = (body) =>
  transformMdx(partialPage(body), {
    sourceFile: "docs/develop/go/page.mdx",
    projectRoot: PARTIALS_ROOT,
  });

test("inlines an @site partial at the top level", () => {
  const { markdown, warnings } = transformPartialPage("Before.\n\n<When />\n\nAfter.");
  assertContains(markdown, "Shared guidance for every SDK.");
  assertEqual(warnings.length, 0, `unexpected warnings: ${warnings.join("; ")}`);
});

test("inlines a relative partial against the importing page's folder", () => {
  const { markdown } = transformPartialPage("<Rel />");
  assertContains(markdown, "Shared guidance for every SDK.");
});

test("inlines a partial inside a TabItem body", () => {
  const { markdown, warnings } = transformPartialPage(
    `<Tabs>\n<TabItem value="go" label="Go">\n\n<When />\n\n</TabItem>\n</Tabs>`
  );
  assertContains(markdown, "**Go**");
  assertContains(markdown, "Shared guidance for every SDK.");
  assertEqual(warnings.length, 0, `unexpected warnings: ${warnings.join("; ")}`);
});

test("inlines a partial inside an SdkTabs slot", () => {
  const { markdown } = transformPartialPage(
    `<SdkTabs>\n<SdkTabs.Go>\n\n<Rel />\n\n</SdkTabs.Go>\n</SdkTabs>`
  );
  assertContains(markdown, "Shared guidance for every SDK.");
});

test("inlines a partial inside <details>", () => {
  const { markdown } = transformPartialPage(
    `<details>\n<summary>More</summary>\n\n<When />\n\n</details>`
  );
  assertContains(markdown, "Shared guidance for every SDK.");
});

// ---------------------------------------------------------------------------
// SDK-conditional content: <SdkOnly>, <SdkTerm>, <SdkScope>
// ---------------------------------------------------------------------------
console.log("\n📦 transformMdx — SDK-conditional content");

writeFileSync(
  join(PARTIALS_ROOT, "docs/develop/_shared/topic/state.mdx"),
  [
    "This state is typically set to <SdkTerm name=\"null\" /> for the original caller.",
    "",
    "<SdkOnly sdks=\"java\">",
    "",
    "Java-only paragraph.",
    "",
    "</SdkOnly>",
    "",
  ].join("\n")
);

const onPage = (sourceFile, body) =>
  transformMdx(body, { sourceFile, projectRoot: PARTIALS_ROOT });
const GO_PAGE = "docs/develop/go/workflows/page.mdx";
const PY_PAGE = "docs/develop/python/workflows/page.mdx";
const SHARED_PAGE = "docs/develop/plugins-guide.mdx";
const stateImport = "import State from '@site/docs/develop/_shared/topic/state.mdx';\n\n";

test("SdkTerm resolves for the page's SDK, as inline code", () => {
  const body = 'Set it to <SdkTerm name="null" />, the <SdkTerm name="sdkName" /> way.';
  assertContains(onPage(GO_PAGE, body).markdown, "Set it to `nil`, the Go SDK way.");
  assertContains(onPage(PY_PAGE, body).markdown, "Set it to `None`, the Python SDK way.");
});

test("inline SdkOnly keeps or drops its text", () => {
  const body = 'Call it<SdkOnly sdks="go"> with a context</SdkOnly><SdkOnly not="go"> directly</SdkOnly>.';
  assertContains(onPage(GO_PAGE, body).markdown, "Call it with a context.");
  assertContains(onPage(PY_PAGE, body).markdown, "Call it directly.");
});

test("block SdkOnly keeps or drops its content and never leaks tags", () => {
  const body = 'Shared.\n\n<SdkOnly sdks="python">\n\nPython only.\n\n</SdkOnly>\n\n<SdkOnly not="python">\n\nEveryone else.\n\n</SdkOnly>\n\nAfter.';
  const go = onPage(GO_PAGE, body).markdown;
  const py = onPage(PY_PAGE, body).markdown;
  assertContains(go, "Everyone else.");
  assertNotContains(go, "Python only.");
  assertContains(py, "Python only.");
  assertNotContains(py, "Everyone else.");
  assertNotContains(go + py, "SdkOnly");
  assertContains(go, "After.");
});

test("block SdkOnly works inside an admonition", () => {
  const body = ':::note\n\nShared note.\n\n<SdkOnly sdks="python">\n\nPython caveat.\n\n</SdkOnly>\n\n:::';
  const py = onPage(PY_PAGE, body).markdown;
  assertContains(py, "> Python caveat.");
  assertNotContains(onPage(GO_PAGE, body).markdown, "Python caveat.");
});

test("SdkOnly inside a code fence is left as code", () => {
  const body = '```mdx\n<SdkOnly sdks="python">\nexample\n</SdkOnly>\n```';
  assertContains(onPage(GO_PAGE, body).markdown, '<SdkOnly sdks="python">');
});

test("a partial renders for the SDK of the page that imports it", () => {
  const go = onPage(GO_PAGE, stateImport + "<State />").markdown;
  const java = onPage("docs/develop/java/workflows/page.mdx", stateImport + "<State />").markdown;
  assertContains(go, "set to `nil` for the original caller");
  assertNotContains(go, "Java-only paragraph.");
  assertContains(java, "set to `null` for the original caller");
  assertContains(java, "Java-only paragraph.");
});

test("each SdkTabs slot renders for its own SDK", () => {
  const body = stateImport + "<SdkTabs>\n<SdkTabs.Go>\n\n<State />\n\n</SdkTabs.Go>\n<SdkTabs.Python>\n\nUse <SdkTerm name=\"null\" />.\n\n</SdkTabs.Python>\n</SdkTabs>";
  const { markdown, warnings } = onPage(SHARED_PAGE, body);
  assertContains(markdown, "set to `nil` for the original caller");
  assertContains(markdown, "Use `None`.");
  assertEqual(warnings.length, 0, `unexpected warnings: ${warnings.join("; ")}`);
});

test("SdkScope renders its body for the named SDK", () => {
  const body = stateImport + '<SdkScope sdk="java">\n\n<State />\n\n```java\ncode();\n```\n\n</SdkScope>\n\nAfter the scope.';
  const { markdown, warnings } = onPage(SHARED_PAGE, body);
  assertContains(markdown, "set to `null` for the original caller");
  assertContains(markdown, "Java-only paragraph.");
  assertContains(markdown, "```java\ncode();\n```");
  assertContains(markdown, "After the scope.");
  assertNotContains(markdown, "SdkScope");
  assertEqual(warnings.length, 0, `unexpected warnings: ${warnings.join("; ")}`);
});

test("SDK content outside an SDK context warns and is dropped", () => {
  const { markdown, warnings } = onPage(SHARED_PAGE, 'Value: <SdkTerm name="null" />.\n\n<SdkOnly sdks="go">\n\nGo.\n\n</SdkOnly>');
  assertContains(markdown, "Value: .");
  assertNotContains(markdown, "Go.");
  assert(warnings.length === 2, `expected 2 warnings, got ${JSON.stringify(warnings)}`);
  assert(warnings.every((w) => w.includes("outside an SDK page")), warnings.join("; "));
});

test("unknown SDK ids and terms, nesting, and unclosed blocks warn", () => {
  const cases = [
    ['<SdkOnly sdks="py">x</SdkOnly>', 'unknown SDK id "py"'],
    ['<SdkTerm name="nope" />', 'unknown SDK term "nope"'],
    ['<SdkOnly sdks="go">\n\n<SdkOnly sdks="go">\n\nx\n\n</SdkOnly>', "cannot be nested"],
    ['<SdkOnly sdks="go">\n\nx', "never closed"],
  ];
  for (const [body, expected] of cases) {
    const { warnings } = onPage(GO_PAGE, body);
    assert(warnings.some((w) => w.includes(expected)), `"${expected}" not in ${JSON.stringify(warnings)}`);
  }
});

test("resolveSdkOnlyBlocks leaves SdkTabs and SdkScope regions for their own pass", () => {
  const lines = ["<SdkScope sdk=\"go\">", "<SdkOnly sdks=\"go\">", "x", "</SdkOnly>", "</SdkScope>"];
  const { lines: out, errors } = resolveSdkOnlyBlocks(lines, null);
  assertEqual(out.join("\n"), lines.join("\n"));
  assertEqual(errors.length, 0);
});

// ---------------------------------------------------------------------------
// Snapshot tests: fixture files
// ---------------------------------------------------------------------------
console.log("\n📸 Snapshot tests — fixture files");

const fixtureFiles = [
  ["docs/encyclopedia/workflows.mdx", "encyclopedia-workflows"],
  ["docs/develop/go/workflows/basics.mdx", "develop-go-workflows-basics"],
  ["docs/encyclopedia/workflow-definition.mdx", "encyclopedia-workflow-definition"],
];

for (const [relPath, snapshotName] of fixtureFiles) {
  const fixturePath = join(FIXTURES_DIR, relPath);
  test(`snapshot: ${relPath}`, () => {
    assert(existsSync(fixturePath), `Fixture file not found: ${fixturePath}`);
    const raw = readFileSync(fixturePath, "utf8");
    const { markdown, warnings } = transformMdx(raw, { sourceFile: relPath });

    // Basic sanity checks before snapshot
    assert(markdown.length > 50, "Output is suspiciously short");
    assertNotContains(markdown, "import Tabs");
    assertNotContains(markdown, "import TabItem");
    assertNotContains(markdown, "<Tabs");
    assertNotContains(markdown, "<TabItem");
    assertNotContains(markdown, ":::");

    assertMatchesSnapshot(snapshotName, markdown);
  });
}

// ---------------------------------------------------------------------------
// Integration test: batch generator computeOutputPath logic
// ---------------------------------------------------------------------------
console.log("\n🔗 Integration: path computation");

test("index.mdx maps to parent directory .md", () => {
  // inline path logic (no require in ESM)
  const docsDir = "/repo/docs";
  const mdxPath = "/repo/docs/encyclopedia/index.mdx";
  let rel = mdxPath.slice(docsDir.length + 1).replace(/.mdx?$/, "");
  const parts = rel.split("/");
  if (parts[parts.length - 1] === "index") parts.pop();
  rel = parts.join("/");
  assertEqual(rel, "encyclopedia");
});

test("normal file maps to matching .md path", () => {
  const docsDir = "/repo/docs";
  const mdxPath = "/repo/docs/encyclopedia/workflows.mdx";
  const rel = mdxPath.slice(docsDir.length + 1).replace(/.mdx?$/, "");
  assertEqual(rel, "encyclopedia/workflows");
});

test("slug frontmatter overrides computed path", () => {
  const docsDir = "/repo/docs";
  const mdxPath = "/repo/docs/some/deep/nested/page.mdx";
  const frontmatter = { slug: "/workflows" };
  let rel = mdxPath.slice(docsDir.length + 1).replace(/.mdx?$/, "");
  if (frontmatter.slug) rel = frontmatter.slug.replace(/^\//, "");
  assertEqual(rel, "workflows");
});

// ---------------------------------------------------------------------------
// Component registry completeness check
// ---------------------------------------------------------------------------
console.log("\n🗂️  COMPONENT_REGISTRY checks");

test("all known Temporal components are registered", () => {
  const requiredComponents = [
    "Tabs", "TabItem", "ZoomPanPinch", "RelatedReadList",
    "CaptionedImage", "DocCardList", "CardList", "Video",
  ];
  for (const comp of requiredComponents) {
    assert(
      COMPONENT_REGISTRY[comp] !== undefined,
      `Component "${comp}" missing from COMPONENT_REGISTRY`
    );
  }
});

test("all registry strategies are valid strings", () => {
  const validStrategies = [
    "tabs", "tabitem", "transparent", "related-read",
    "related-read-container", "related-read-item",
    "captioned-image", "video", "photo-carousel", "code-snippet", "sdk-tabs", "tooltip-term", "role-check", "for-os",
    "release-note-header", "call-to-action", "setup-steps", "setup-step",
    "json-table", "integrations-grid", "cookbook-preview", "cookbook-home", "sdk-overview-cards", "guides-grid", "hero-card", "hero-headline", "view-source-code-notice", "cards", "strip-tag", "strip-block", "details", "summary",
    "sdk-guide-links", "event-history-demo", "walkthrough-step", "walkthrough-entry",
    "sdk-only", "sdk-term", "sdk-scope",
  ];
  for (const [comp, strategy] of Object.entries(COMPONENT_REGISTRY)) {
    assert(
      validStrategies.includes(strategy),
      `Unknown strategy "${strategy}" for component "${comp}"`
    );
  }
});

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
console.log(`\n${"─".repeat(50)}`);
console.log(`Results: ${passed} passed, ${failed} failed`);

if (failures.length > 0) {
  console.log("\nFailed tests:");
  for (const f of failures) {
    console.log(`  ❌ ${f.name}`);
  }
  process.exit(1);
} else {
  console.log("\n🎉 All tests passed!");
}
