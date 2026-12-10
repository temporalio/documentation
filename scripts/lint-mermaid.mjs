// Checks every ```mermaid block in docs/ by rendering it the way the build
// does (plugins/pele/remarkPlugin.js), so a diagram that passes here also
// builds. Faster than a full build for catching a broken diagram.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const { renderDiagram } = createRequire(import.meta.url)('../plugins/pele/remarkPlugin.js');
const DOCS_ROOT = path.resolve('docs');
const MARKDOWN_EXTENSIONS = new Set(['.md', '.mdx']);

function isMarkdownFile(filePath) {
  return MARKDOWN_EXTENSIONS.has(path.extname(filePath));
}

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await walk(fullPath)));
    } else if (entry.isFile() && isMarkdownFile(fullPath)) {
      results.push(fullPath);
    }
  }
  return results;
}

function extractMermaidBlocks(content) {
  const lines = content.split(/\r?\n/);
  const blocks = [];
  let inBlock = false;
  let blockStartLine = 0;
  let blockLines = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!inBlock) {
      if (/^\s*```mermaid\s*$/.test(line)) {
        inBlock = true;
        blockStartLine = i + 2; // first content line, 1-indexed
        blockLines = [];
      }
      continue;
    }

    if (/^\s*```\s*$/.test(line)) {
      blocks.push({
        startLine: blockStartLine,
        content: blockLines.join('\n'),
      });
      inBlock = false;
      blockLines = [];
      continue;
    }

    blockLines.push(line);
  }

  if (inBlock) {
    blocks.push({
      startLine: blockStartLine,
      content: blockLines.join('\n'),
      unterminated: true,
    });
  }

  return blocks;
}

async function lintFile(filePath) {
  const content = await fs.readFile(filePath, 'utf8');
  const blocks = extractMermaidBlocks(content);
  const errors = [];

  for (const block of blocks) {
    if (block.unterminated) {
      errors.push({
        filePath,
        line: block.startLine,
        message: 'Unterminated mermaid code fence.',
      });
      continue;
    }

    if (!block.content.trim()) {
      continue;
    }

    try {
      renderDiagram(block.content, 'lint-');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // Pele's PeleError carries the line within the diagram, counted from 1.
      const relativeLine = error && Number.isInteger(error.line) && error.line > 0 ? error.line : null;
      const absoluteLine = relativeLine ? block.startLine + relativeLine - 1 : block.startLine;
      errors.push({
        filePath,
        line: absoluteLine,
        message,
      });
    }
  }

  return errors;
}

async function main() {
  const markdownFiles = await walk(DOCS_ROOT);
  const allErrors = [];

  for (const filePath of markdownFiles) {
    const fileErrors = await lintFile(filePath);
    allErrors.push(...fileErrors);
  }

  if (allErrors.length > 0) {
    console.error(`Mermaid lint failed with ${allErrors.length} error(s):`);
    for (const err of allErrors) {
      const relPath = path.relative(process.cwd(), err.filePath);
      console.error(`- ${relPath}:${err.line} ${err.message}`);
    }
    process.exit(1);
  }

  console.log(`Mermaid lint passed. Checked ${markdownFiles.length} markdown files.`);
}

await main();
