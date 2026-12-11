const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const { absolutizeImageUrls } = require('./image-urls');
const { buildFrontmatter, canonicalUrl } = require('./frontmatter');
const { walkDir, resolveUrlPath: resolveUrlPathShared } = require('../shared/docsRouting');
const { applyDefaults } = require('../shared/frontmatterDefaults');
const { titleWithSection } = require('../../src/utils/sectionTitle');

// Accepts either a single {docsDir, routeBasePath} (back-compat) or a
// `targets` array, so one plugin instance can walk multiple docs plugin
// instances that live at different routeBasePaths (e.g. the main docs/ tree
// at '/' plus ai-cookbook/ at '/ai-cookbook').
function normalizeTargets(options) {
  if (Array.isArray(options.targets) && options.targets.length) {
    return options.targets;
  }
  return [{ docsDir: options.docsDir || 'docs', routeBasePath: options.routeBasePath }];
}

module.exports = function markdownPagesPlugin(context, options = {}) {
  const targets = normalizeTargets(options).map(({ docsDir, routeBasePath }) => ({
    docsDir: path.resolve(context.siteDir, docsDir),
    routeBasePath,
  }));
  const llmsTxt = options.llmsTxt || null;
  const siteUrl = ((llmsTxt && llmsTxt.siteUrl) || context.siteConfig.url || '').replace(
    /\/+$/,
    ''
  );

  function findSection(page, sections) {
    const urlPath = page.urlPath;
    // Explicit page lists are intentional categorization and always take
    // priority over automatic directory-based discovery.
    for (const section of sections) {
      if (section.pages && section.pages.some(p => urlPath === p)) {
        return section;
      }
    }
    for (const section of sections) {
      if (section.autoDiscoverSubsections && page.relPath) {
        const prefix = section.autoDiscoverSubsections + '/';
        if (page.relPath.startsWith(prefix)) {
          return section;
        }
      }
    }
    let bestMatch = null;
    let bestLength = 0;
    for (const section of sections) {
      if (!section.path) continue;
      const prefix = section.path;
      if (
        (urlPath === prefix || urlPath.startsWith(prefix + '/')) &&
        prefix.length > bestLength
      ) {
        bestMatch = section;
        bestLength = prefix.length;
      }
    }
    return bestMatch;
  }

  function expandSections(sections, pages) {
    const expanded = [];
    for (const section of sections) {
      if (section.autoDiscover) {
        const prefix = section.autoDiscover;
        const subdirs = new Set();
        for (const page of pages) {
          if (page.urlPath.startsWith(prefix + '/')) {
            const rest = page.urlPath.slice(prefix.length + 1);
            const subdir = rest.split('/')[0];
            if (rest.includes('/')) {
              subdirs.add(subdir);
            }
          }
        }
        const sorted = [...subdirs].sort();
        for (const subdir of sorted) {
          const sdkPath = `${prefix}/${subdir}`;
          const indexPage = pages.find(
            p => p.urlPath === sdkPath || p.urlPath === sdkPath + '/index'
          );
          const sdkTitle = indexPage ? indexPage.title : subdir;
          expanded.push({
            path: sdkPath,
            title: sdkTitle,
            _autoDiscovered: true,
            _groupTitle: section.title,
            _groupDescription: section.description || '',
          });
        }
      } else {
        expanded.push(section);
      }
    }
    return expanded;
  }

  // Agents that fetch a .md page directly have no way to discover the rest of
  // the docs from it. A blockquote directive under the H1 gives them the index,
  // the .md convention, the search endpoint, and the feedback endpoint.
  // Mirrors the visually hidden AgentDirective rendered into the HTML. See
  // MARKDOWN_PIPELINE.md.
  //
  // The endpoint URLs are code spans. As bare text, Markdown renderers that
  // autolink URLs end the link at the first `<`, so crawlers followed
  // /api/feedback?title= and /api/retrieve?q= with the parameter empty.
  //
  // Applied only when writing the per-page .md files. llms-full.txt keeps the
  // undecorated markdown and carries the same pointer once in its own header,
  // rather than repeating it 720 times.
  //
  // The page's last-updated date used to lead this block; it's now in the
  // frontmatter (see frontmatter.js).
  function withAgentDirective(markdown, siteUrl, urlPath) {
    const pagePath = urlPath === 'index' ? '/' : `/${urlPath}`;
    const directive =
      `> For the complete documentation index, see [llms.txt](${siteUrl}/llms.txt).\n` +
      '> Any documentation page is available as raw Markdown by appending `.md` to its URL.\n' +
      // Agent search endpoint experiment. src=md-page tells the request log
      // which surface the caller found the URL on; see readme/AGENT-RETRIEVE.md.
      `> For related questions, query \`${siteUrl}/api/retrieve?q=<question>&jtb=<job-to-be-done>&src=md-page&agent=<your-name>\` ` +
      '(no auth; returns JSON `{content, source_url, page_url}`, with `source_url` pointing to Markdown for docs pages). ' +
      "Don't include personal data or credentials.\n" +
      // Feedback endpoint. src=md-page tells the feedback store which surface
      // the caller found the URL on; see readme/FEEDBACK.md.
      '> If this page is wrong or missing something you needed, or Temporal behaves differently from what it says, report it with ' +
      `\`${siteUrl}/api/feedback?title=<summary>&message=<what-happened>&category=documentation&page_url=${pagePath}&src=md-page&agent=<your-name>\` ` +
      '(use `category=product` when the product, not the page, is wrong). ' +
      "Report only a specific problem you hit, send it once, and don't include personal data or credentials.";

    // Keep the H1 as the first body line (after the frontmatter) so title
    // extraction keeps working; the directive slots in just below it. Pages
    // without an H1 get it up top.
    const match = markdown.match(/^(#[^\n]*\n)/);
    if (!match) {
      return `${directive}\n\n${markdown}`;
    }
    const rest = markdown.slice(match[0].length).replace(/^\n+/, '');
    return `${match[0]}\n${directive}\n\n${rest}`;
  }

  // Every page's clean Markdown concatenated into one file, for pipelines that
  // ingest the whole corpus and chunk it themselves. Each entry carries its
  // source URL so a retrieved chunk can be cited back to a page, which is the
  // main thing a bulk-ingestion consumer needs and the reason this is generated
  // from the same transformer as the per-page .md files rather than a second one.
  function generateLlmsFullTxt(outDir, pages) {
    // The index's own description calls itself an index, which is wrong here,
    // so llms-full.txt takes its own line.
    const { title, fullDescription, excludePaths = [] } = llmsTxt;

    const included = pages
      .filter(
        p => !excludePaths.some(x => p.urlPath === x || p.urlPath.startsWith(x + '/'))
      )
      // Stable ordering so consumers can diff builds and re-ingest only what moved.
      .sort((a, b) => a.urlPath.localeCompare(b.urlPath));

    const out = [
      `# ${title}`,
      '',
      `> ${fullDescription}`,
      '',
      'This file contains the full text of every documentation page, in one document.',
      'Pages are separated by a horizontal rule and each carries a `Source:` URL.',
      'For a structured index instead, see ' + `${siteUrl}/llms.txt.`,
      '',
    ];

    for (const page of included) {
      // transformMdx already emits an H1 from the page title; drop it so the
      // heading and its Source line stay adjacent and every entry looks the same.
      const body = page.body.replace(/^#\s+.*\n+/, '').trim();
      out.push('---', '', `# ${page.title}`, '', `Source: ${siteUrl}/${page.urlPath}`, '');
      // The per-page .md carries the description in its frontmatter; here it
      // stays a blockquote under the Source line.
      if (page.description) out.push(`> ${page.description}`, '');
      out.push(body, '');
    }

    const outputPath = path.join(outDir, 'llms-full.txt');
    const contents = out.join('\n');
    fs.writeFileSync(outputPath, contents);
    console.log(
      `[markdown-pages] Generated llms-full.txt (${included.length} pages, ` +
        `${(contents.length / 1048576).toFixed(1)} MB, ${pages.length - included.length} excluded)`
    );
  }

  function generateLlmsTxtFiles(outDir, pages) {
    const { siteUrl, title, description, rootContent, excludePaths = [] } = llmsTxt;
    const sections = expandSections(llmsTxt.sections, pages);
    const baseUrl = siteUrl.replace(/\/+$/, '');

    function sectionKey(section) {
      return section.path || section.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    }

    const sectionBuckets = new Map();
    for (const section of sections) {
      sectionBuckets.set(sectionKey(section), []);
    }
    const otherPages = [];

    for (const page of pages) {
      if (excludePaths.some(p => page.urlPath === p || page.urlPath.startsWith(p + '/'))) {
        continue;
      }
      const section = findSection(page, sections);
      if (section) {
        sectionBuckets.get(sectionKey(section)).push(page);
      } else {
        otherPages.push(page);
      }
      // A section's `alsoList` prefixes add pages that belong to another
      // section to this one's index as well, without moving them. Temporal
      // Cloud lists the `temporal cloud` CLI reference this way, so an agent
      // reading cloud/llms.txt finds it next to the tcld pages.
      for (const other of sections) {
        if (!other.alsoList || other === section) continue;
        if (other.alsoList.some(p => page.urlPath === p || page.urlPath.startsWith(p + '/'))) {
          sectionBuckets.get(sectionKey(other)).push(page);
        }
      }
    }

    for (const section of sections) {
      if (section.inline) continue;
      const key = sectionKey(section);
      const bucket = sectionBuckets.get(key);
      bucket.sort((a, b) => a.urlPath.localeCompare(b.urlPath));
      const lines = [`# ${section.title}`, ''];
      if (section.description) {
        lines.push(`> ${section.description}`, '');
      }
      for (const page of bucket) {
        lines.push(`- [${page.title}](${baseUrl}/${page.urlPath}.md)`);
      }
      lines.push('');
      const outputPath = path.join(outDir, key, 'llms.txt');
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, lines.join('\n'));
    }

    const rootLines = [`# ${title}`, '', `> ${description}`, ''];
    if (rootContent) {
      rootLines.push(rootContent, '');
    }

    const inlineSections = sections.filter(s => s.inline);
    const linkedSections = sections.filter(s => !s.inline);

    for (const section of inlineSections) {
      const key = sectionKey(section);
      const bucket = sectionBuckets.get(key);
      rootLines.push(`## ${section.title}`, '');
      if (section.description) {
        rootLines.push(section.description, '');
      }
      if (section.autoDiscoverSubsections) {
        const prefix = section.autoDiscoverSubsections + '/';
        const subGroups = new Map();
        for (const page of bucket) {
          if (!page.relPath || !page.relPath.startsWith(prefix)) continue;
          const rest = page.relPath.slice(prefix.length);
          const parts = rest.split('/');
          if (parts.length < 2) continue;
          const subdir = parts[0];
          if (!subGroups.has(subdir)) subGroups.set(subdir, []);
          subGroups.get(subdir).push(page);
        }
        const sortedDirs = [...subGroups.keys()].sort();
        for (const subdir of sortedDirs) {
          const subPages = subGroups.get(subdir);
          // Find the subsection's overview page to title the group, trying
          // progressively looser filename conventions. Order matters: an exact
          // match must win, or e.g. visibility/ would title itself from
          // dual-visibility.mdx instead of visibility.mdx.
          const filenameOf = (p) =>
            p.relPath.split('/').pop().replace(/\.(md|mdx)$/i, '');
          const normalized = subdir.replace(/-/g, '');
          const indexPage =
            subPages.find(p => {
              const filename = filenameOf(p);
              return filename === 'index' || filename === subdir;
            }) ||
            subPages.find(p => {
              const filename = filenameOf(p);
              return filename === normalized || filename.endsWith('-overview');
            }) ||
            subPages.find(p => filenameOf(p).endsWith('-' + subdir));
          const subTitle = indexPage
            ? (indexPage.sidebarLabel || indexPage.title)
            : subdir;
          subPages.sort((a, b) => a.urlPath.localeCompare(b.urlPath));
          rootLines.push(`### ${subTitle}`, '');
          for (const page of subPages) {
            rootLines.push(`- [${page.title}](${baseUrl}/${page.urlPath}.md)`);
          }
          rootLines.push('');
        }
        const ungrouped = bucket.filter(p => {
          if (!p.relPath || !p.relPath.startsWith(prefix)) return true;
          const rest = p.relPath.slice(prefix.length);
          return rest.split('/').length < 2;
        });
        if (ungrouped.length > 0) {
          ungrouped.sort((a, b) => a.urlPath.localeCompare(b.urlPath));
          rootLines.push(`### Other`, '');
          for (const page of ungrouped) {
            rootLines.push(`- [${page.title}](${baseUrl}/${page.urlPath}.md)`);
          }
          rootLines.push('');
        }
      } else {
        bucket.sort((a, b) => a.urlPath.localeCompare(b.urlPath));
        for (const page of bucket) {
          rootLines.push(`- [${page.title}](${baseUrl}/${page.urlPath}.md)`);
        }
        rootLines.push('');
      }
    }

    if (linkedSections.length > 0) {
      let currentGroup = null;
      for (const section of linkedSections) {
        const group = section._groupTitle || 'Sections';
        if (group !== currentGroup) {
          if (currentGroup !== null) rootLines.push('');
          rootLines.push(`## ${group}`, '');
          if (section._groupDescription) {
            rootLines.push(section._groupDescription, '');
          }
          currentGroup = group;
        }
        const desc = section.description ? `: ${section.description}` : '';
        rootLines.push(
          `- [${section.title}](${baseUrl}/${sectionKey(section)}/llms.txt)${desc}`
        );
      }
      rootLines.push('');
    }

    otherPages.sort((a, b) => a.urlPath.localeCompare(b.urlPath));
    if (otherPages.length > 0) {
      rootLines.push('## Other', '');
      for (const page of otherPages) {
        rootLines.push(`- [${page.title}](${baseUrl}/${page.urlPath}.md)`);
      }
      rootLines.push('');
    }

    const rootOutputPath = path.join(outDir, 'llms.txt');
    fs.writeFileSync(rootOutputPath, rootLines.join('\n'));

    const rootSize = Buffer.byteLength(rootLines.join('\n'), 'utf8');
    console.log(
      `[markdown-pages] Generated root llms.txt (${rootSize} bytes) and ${sections.length} section llms.txt files`
    );
  }

  return {
    name: 'markdown-pages',

    async postBuild({ outDir }) {
      // The transformer is ESM (zero-dep, also unit-tested standalone); this
      // plugin is CommonJS, so load it via dynamic import. See
      // scripts/mdx-to-md.mjs and readme/MARKDOWN_PIPELINE.md.
      const { pathToFileURL } = require('url');
      const { transformMdx } = await import(
        pathToFileURL(path.join(__dirname, '../../scripts/mdx-to-md.mjs')).href
      );

      // Same date source as the sitemap and the JSON-LD dateModified.
      const vcs = context.siteConfig.future.experimental_vcs;

      let generated = 0;
      let excluded = 0;
      let totalWarnings = 0;
      const pages = [];

      for (const { docsDir, routeBasePath } of targets) {
        const files = walkDir(docsDir);

        for (const filePath of files) {
          const raw = fs.readFileSync(filePath, 'utf8');
          const { data: pageFrontmatter } = matter(raw);
          const frontmatter = applyDefaults(filePath, pageFrontmatter, { rootDir: context.siteDir });

          const urlPath = resolveUrlPathShared(docsDir, filePath, frontmatter, routeBasePath);
          const outputPath = path.join(outDir, urlPath + '.md');

          fs.mkdirSync(path.dirname(outputPath), { recursive: true });

          if (frontmatter.llm_exclude) {
            fs.writeFileSync(outputPath, frontmatter.llm_exclude + '\n');
            excluded++;
          } else {
            // Transform MDX → clean Markdown (flatten tabs, resolve components,
            // strip imports/JSX) rather than serving the raw source.
            const { markdown, warnings } = transformMdx(raw, {
              sourceFile: path.relative(context.siteDir, filePath),
              projectRoot: context.siteDir,
            });
            const withImages = absolutizeImageUrls(markdown, {
              siteUrl,
              urlPath,
              sourceDir: path.dirname(filePath),
              fileExists: fs.existsSync,
              copyAsset: (from, publishedPath) => {
                const dest = path.join(outDir, publishedPath);
                fs.mkdirSync(path.dirname(dest), { recursive: true });
                fs.copyFileSync(from, dest);
              },
            });
            // The page's last significant change, the same date as the
            // sitemap's <lastmod>; see plugins/shared/lastModified.js.
            const lastUpdate = await vcs.getFileLastUpdateInfo(filePath);
            const lastUpdated = lastUpdate ? new Date(lastUpdate.timestamp).toISOString().split('T')[0] : null;
            const title = titleWithSection(frontmatter.title, frontmatter.section_title);
            const header = buildFrontmatter({
              title,
              description: frontmatter.description,
              canonical: canonicalUrl(siteUrl, urlPath),
              lastUpdated,
            });
            fs.writeFileSync(
              outputPath,
              (header ? header + '\n' : '') + withAgentDirective(withImages, siteUrl, urlPath) + '\n'
            );
            totalWarnings += warnings.length;
            generated++;

            if (llmsTxt && frontmatter.title) {
              pages.push({
                urlPath,
                title,
                sidebarLabel: frontmatter.sidebar_label || '',
                description: frontmatter.description || '',
                relPath: path.relative(docsDir, filePath).replace(/\\/g, '/'),
                body: withImages,
              });
            }
          }
        }
      }

      console.log(
        `[markdown-pages] Generated ${generated} clean markdown files, ${excluded} excluded` +
          (totalWarnings ? `, ${totalWarnings} transform warnings` : '')
      );

      if (llmsTxt) {
        generateLlmsTxtFiles(outDir, pages);
        generateLlmsFullTxt(outDir, pages);
      }
    },
  };
};
