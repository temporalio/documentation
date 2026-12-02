//@ts-check
const fs = require('fs');
const path = require('path');
const { prismDarkTheme, prismLightTheme } = require('./src/prismThemes');
const { ALGOLIA_APP_ID, ALGOLIA_SEARCH_API_KEY, ALGOLIA_INDEX_NAME } = require('./src/constants/algolia');
const mermaidTheme = require('./src/constants/mermaidTheme');
const { AEONIK_LIGHT_FILENAME, AEONIK_REGULAR_FILENAME } = require('./src/constants/preloadFonts');
const { createDocsVcs } = require('./plugins/shared/lastModified');

// Google Consent Mode bootstrap. Injected as a synchronous inline <head> script
// (below) so it registers the denied consent default before the GTM container
// loads. See static/scripts/googletag.js for why the ordering matters.
const googleTagBootstrap = fs.readFileSync(path.join(__dirname, 'static/scripts/googletag.js'), 'utf8');

/** @type {import('@docusaurus/types').DocusaurusConfig} */

module.exports = async function createConfigAsync() {
  return {
    title: 'Temporal Documentation',
    tagline: 'Build invincible applications',
    url: 'https://docs.temporal.io',
    baseUrl: '/',
    onBrokenLinks: 'throw',
    onBrokenAnchors: 'throw',
    favicon: 'favicon.ico',
    // Aeonik Light/Regular are used above the fold on every page (headings,
    // sidebar nav). Preloading them here covers non-Vercel previews; the
    // production Link header in vercel.json is what lets the browser fetch
    // them before it even has the HTML to parse this tag from. Filenames
    // come from src/constants/preloadFonts.js — see that file and
    // bin/check-font-preload-hash.js for why they're hardcoded.
    headTags: [
      {
        tagName: 'script',
        attributes: {},
        innerHTML: googleTagBootstrap,
      },
      // Agentic Resource Discovery (ARD): points agents at the manifest of
      // Temporal's MCP servers and skills, which temporal.io publishes for
      // the whole domain. Vercel sends the same link as an HTTP Link header.
      {
        tagName: 'link',
        attributes: {
          rel: 'ard',
          href: 'https://temporal.io/.well-known/ard.json',
          type: 'application/json',
        },
      },
      {
        tagName: 'link',
        attributes: {
          rel: 'preload',
          href: `/assets/fonts/${AEONIK_LIGHT_FILENAME}`,
          as: 'font',
          type: 'font/woff2',
          crossorigin: 'anonymous',
        },
      },
      {
        tagName: 'link',
        attributes: {
          rel: 'preload',
          href: `/assets/fonts/${AEONIK_REGULAR_FILENAME}`,
          as: 'font',
          type: 'font/woff2',
          crossorigin: 'anonymous',
        },
      },
    ],
    organizationName: 'temporalio', // Usually your GitHub org/user name.
    projectName: 'temporal-documentation', // Usually your repo name.
    // JSON-LD structured data (Organization/SoftwareApplication/WebPage) is
    // rendered per-page instead of injected globally here — see
    // src/theme/DocItem/StructuredData and src/constants/organizationSchema.
    // A single global block would put the full Organization property set on
    // every page, which is exactly the drift risk the JSON-LD audit flagged.
    clientModules: [
      './src/client/remote-amplitude-analytics.js',
      './src/client/scrollSidebarToActivePage.ts',
      './src/client/detectOs.js',
      './src/client/botid.ts',
      './src/client/webmcp/index.js',
    ],
    themeConfig: {
      colorMode: {
        defaultMode: 'dark',
        disableSwitch: false,
        respectPrefersColorScheme: true,
      },
      metadata: [
        { name: 'robots', content: 'follow, index' },
        { property: 'og:type', content: 'website' },
      ],
      image: '/img/assets/open-graph-shiny.jpg',
      prism: {
        theme: prismLightTheme,
        darkTheme: prismDarkTheme,
        additionalLanguages: ['java', 'ruby', 'php', 'csharp', 'toml', 'bash', 'docker', 'hcl'],
      },
      docs: {
        sidebar: {
          hideable: true,
          autoCollapseCategories: true,
        },
      },
      // announcementBar: {
      //   id: "replay_announcement",
      //   content: 'Replay is coming to London, March 3-5! <a href="https://www.eventbrite.com/e/replay-conference-2025-tickets-1045108576887">Secure your ticket</a>',
      //   backgroundColor: "#312e81",
      //   textColor: "#ffffff",
      //   isCloseable: true,
      // },
      navbar: {
        hideOnScroll: false,
        logo: {
          alt: 'Temporal logo',
          src: 'img/assets/temporal-logo-dark.svg',
          srcDark: 'img/assets/temporal-logo.svg',
          href: 'https://temporal.io',
        },
        items: [
          {
            label: 'Home',
            to: '/',
            position: 'left',
            activeBasePath: 'none',
          },
          {
            label: 'Courses',
            href: 'https://learn.temporal.io/getting_started/',
            right: 'left',
          },
          {
            label: 'SDKs',
            href: '/develop',
            right: 'left',
          },
          {
            label: 'Durable AI',
            to: '/ai',
            activeBasePath: 'ai',
            position: 'left',
          },
          // hide this for now, making this a soft-launch
          // {
          //   label: 'Design Patterns',
          //   to: '/design-patterns',
          //   activeBasePath: 'design-patterns',
          //   position: 'left',
          // },
          {
            label: 'Code Exchange',
            href: 'https://temporal.io/code-exchange',
            position: 'left',
          },
          {
            label: 'Temporal Cloud',
            to: '/cloud',
            activeBasePath: 'cloud',
            position: 'left',
          },
          {
            type: 'custom-askAI',
            position: 'right',
          },
        ],
      },
      footer: {
        logo: {
          alt: 'Temporal logo',
          src: 'img/favicon.png',
          href: 'https://temporal.io',
          width: 24,
        },
        copyright: `Copyright © ${new Date().getFullYear()} Temporal Technologies Inc.`,
        links: [
          {
            title: 'Resources',
            items: [
              {
                label: 'Glossary',
                to: '/glossary',
              },
              {
                label: 'Learn Temporal',
                href: 'https://learn.temporal.io',
              },
              {
                label: 'Code Exchange',
                href: 'https://temporal.io/code-exchange',
              },
              {
                label: 'Blog',
                href: 'https://temporal.io/blog',
              },
              {
                label: 'YouTube',
                href: 'https://www.youtube.com/c/Temporalio',
              },
              {
                label: 'Support forum',
                href: 'https://community.temporal.io/',
              },
              {
                label: 'Ask an expert',
                href: 'https://pages.temporal.io/ask-an-expert',
              },
            ],
          },
          {
            title: 'Company',
            items: [
              {
                label: 'Temporal Cloud',
                href: 'https://temporal.io/cloud',
              },
              {
                label: 'GitHub',
                href: 'https://github.com/temporalio',
              },
              {
                label: 'Trust Center',
                href: 'https://trust.temporal.io/',
              },
              {
                label: 'Security',
                href: 'https://temporal.io/security',
              },
              {
                label: 'Changelog',
                href: 'https://temporal.io/changelog',
              },
            ],
          },
          {
            title: 'For agents',
            items: [
              {
                label: 'Develop with AI',
                to: '/with-ai',
              },
              {
                label: 'llms.txt',
                href: 'https://docs.temporal.io/llms.txt',
              },
            ],
          },
        ],
      },
      algolia: {
        apiKey: ALGOLIA_SEARCH_API_KEY,
        indexName: ALGOLIA_INDEX_NAME,
        externalUrlRegex: 'temporal\\.io',
        // contextualSearch: true, // Optional; if you have different version of docs etc (v1 and v2), doesn't display dup results
        appId: ALGOLIA_APP_ID, // Optional, if you run the DocSearch crawler on your own
        // algoliaOptions: {}, // Optional, if provided by Algolia
        searchPagePath: false, // Disable default search page - using custom implementation at src/pages/search.tsx
        insights: true,
        searchParameters: {
          attributesToRetrieve: [
            'hierarchy',
            'content',
            'anchor',
            'url',
            'url_without_anchor',
            'type',
            'sdk_language',
            'section_title',
          ],
        },
      },
      mermaid: {
        theme: mermaidTheme.theme,
        options: {
          themeVariables: { fontFamily: mermaidTheme.fontFamily },
          flowchart: mermaidTheme.flowchart,
          sequence: mermaidTheme.sequence,
          state: mermaidTheme.state,
        },
      },
    },
    presets: [
      [
        '@docusaurus/preset-classic',
        {
          // Will be passed to @docusaurus/plugin-content-docs
          docs: {
            sidebarPath: require.resolve('./sidebars.js'),
            routeBasePath: '/',
            exclude: ['**/_*.{js,jsx,ts,tsx,md,mdx}', '**/_*/**', '**/clusters/**', '**/ai-cookbook/**'], // partials (underscore-prefixed) + context content we don't render
            editUrl: 'https://github.com/temporalio/documentation/blob/main/',
            /**
             * Whether to display the author who last updated the doc.
             */
            showLastUpdateAuthor: false,
            /**
             * Computes each page's lastUpdatedAt (from future.experimental_vcs)
             * for the JSON-LD dateModified. It isn't displayed:
             * src/theme/EditMetaRow leaves out the visible line.
             */
            showLastUpdateTime: true,
            /**
             * Skip the next release docs when versioning is enabled.
             * This will not generate HTML files in the production build for documents
             * in `/docs/next` directory, only versioned docs.
             */
            // excludeNextVersionDocs: false,
            includeCurrentVersion: true, // excludeNextVersionDocs is now deprecated
            // docs/tags.yml declares explicit permalinks for a handful of tags whose
            // auto-generated kebabCase slug is wrong; that file's mere existence makes
            // Docusaurus treat every other page's inline `tags` frontmatter as "unknown"
            // and warn. We don't have (or want) a fully closed tag vocabulary, so ignore.
            onInlineTags: 'ignore',
            // // below remark plugin disabled until we can figure out why it is not transpiling to ESNext properly - swyx
            // // original PR https://github.com/temporalio/documentation/pull/496/files
            admonitions: {
              keywords: ['note', 'tip', 'info', 'caution', 'danger'],
            },
            remarkPlugins: [require('./plugins/og-image/remarkPlugin')],
          },
          theme: {
            customCss: require.resolve('./src/css/custom.css'),
          },
          // Will be passed to @docusaurus/plugin-content-blog
          // options: https://docusaurus.io/docs/api/plugins/@docusaurus/plugin-content-blog
          // blog: {},
          // Will be passed to @docusaurus/theme-classic.
          // gtag: {
          //   trackingID: "GTM-TSXFPF2",
          //   // Optional fields.
          //   anonymizeIP: false, // Should IPs be anonymized?
          // },
          // Will be passed to @docusaurus/plugin-content-sitemap
          sitemap: {
            // lastmod comes from future.experimental_vcs below: the last commit
            // that changed a page's body by 20+ words, not its last commit.
            // Google ignores changefreq and priority, and identical values on
            // every URL tell other crawlers nothing, so they're omitted.
            lastmod: 'date',
            changefreq: null,
            priority: null,
            filename: 'sitemap.xml',
            ignorePatterns: ['/getting-started', '/changelog', '/blog', '/blog/**', '/search'],
          },
        },
      ],
    ],
    scripts: [
      {
        src: 'https://widget.kapa.ai/kapa-widget.bundle.js',
        'data-button-hide': 'true',
        'data-website-id': '91a88508-9cdc-441f-b1df-37aa9329e6bc',
        'data-project-name': 'Temporal',
        'data-project-color': '#000000',
        'data-mcp-enabled': 'true',
        'data-mcp-server-url': 'https://temporal.mcp.kapa.ai',
        'data-webmcp-enabled': 'true',
        'data-project-logo': 'https://avatars.githubusercontent.com/u/56493103?s=280&v=4',
        'data-modal-title': "Temporal's AI developer assistant",
        'data-user-analytics-fingerprint-enabled': true,
        'data-modal-disclaimer':
          "I am Temporal's AI developer assistant. I can access developer docs, forum posts, product blogs, and SDK references. Responses are generated by combining various sources to provide the best possible answer, however I may not be fully accurate, so please use your best judgement. If you have feedback please give a thumbs up or down as I continue to improve.",
        'data-modal-example-questions': [
          'What is Temporal?',
          'How do I get started using Temporal?',
          'I need a Workflow written in TypeScript',
          'How do Signals work?',
        ],
        async: true,
        defer: true,
      },
    ],
    plugins: [
      [
        './plugins/cloud-region-counts',
        {
          regionFiles: {
            aws: 'docs/cloud/references/regions/awsregions.md',
            gcp: 'docs/cloud/references/regions/gcpregions.md',
            azure: 'docs/cloud/references/regions/azureregions.md',
          },
        },
      ],
      [
        '@docusaurus/plugin-content-docs',
        {
          id: 'ai-cookbook',
          path: 'ai-cookbook',
          routeBasePath: 'ai/cookbook', // published at /ai/cookbook/* ✅
          sidebarPath: false, // no left nav for these pages ✅
          // optional polish:
          showLastUpdateAuthor: true,
          showLastUpdateTime: true,
          // use a custom item to center the content:
          docItemComponent: '@site/src/components/Cookbook/DocItem/CookbookDocItem',
          // Same remark plugin the main docs preset uses (see the `docs` preset
          // option above) — injects the generated og:image path as real front
          // matter during MDX compilation so it survives client hydration.
          // footerText must match the og-image plugin's ai-cookbook target
          // below, or the hash this injects won't match what postBuild renders.
          remarkPlugins: [[require('./plugins/og-image/remarkPlugin'), { footerText: 'AI COOKBOOK' }]],
        },
      ],
      [
        require.resolve('./plugins/cookbook-index'),
        {
          docsDir: 'ai-cookbook', // change if your folder differs
          routeBasePath: 'ai/cookbook', // change if you use a different base
        },
      ],
      require.resolve('./plugins/sidebar-index'),
      [
        require.resolve('./plugins/markdown-pages'),
        {
          targets: [
            { docsDir: 'docs', routeBasePath: '/' },
            { docsDir: 'ai-cookbook', routeBasePath: 'ai/cookbook' },
          ],
          llmsTxt: {
            siteUrl: 'https://docs.temporal.io',
            title: 'Temporal Platform Documentation',
            description:
              "This file is a structured index of Temporal's documentation, following the llmstxt.org standard. Temporal is an open-source platform for building crash-proof applications that resume exactly where they left off after failures.",
            fullDescription:
              "This file is the complete text of Temporal's documentation, intended for bulk ingestion. Temporal is an open-source platform for building crash-proof applications that resume exactly where they left off after failures.",
            rootContent:
              'To fetch any page as raw Markdown, append `.md` to its URL path (e.g., `https://docs.temporal.io/workflows.md`).\n\n' +
              'Every page concatenated into one file is available at `https://docs.temporal.io/llms-full.txt`. ' +
              'It is roughly 7 MB, which exceeds most context windows. Prefer the section indexes below and fetch individual `.md` pages; ' +
              'use the full text for bulk ingestion.\n\n' +
              "This documentation reflects the latest Temporal SDK and Platform behavior. If you're working with an older SDK version, verify API compatibility before applying suggestions from this content.\n\n" +
              // Agent search endpoint experiment. The src value tells the request
              // log which surface the caller found the URL on; see readme/AGENT-RETRIEVE.md.
              '## Agent instructions for querying Temporal documentation\n\n' +
              'For questions about Temporal (Workflows, Activities, Workers, SDKs, Temporal Cloud, the CLI, self-hosting), you can query the documentation directly instead of relying on web search or training data. ' +
              'The endpoint returns the passages that answer the question from the current docs, each with its source URL.\n\n' +
              'Use this public endpoint. No authentication is required.\n\n' +
              '```\nGET https://docs.temporal.io/api/retrieve?q=<question>&jtb=<job-to-be-done>&src=llms&agent=<your-name>\n```\n\n' +
              'When querying:\n\n' +
              '- **Ask a specific, complete question.** Name the SDK language and feature where relevant, for example "Python SDK" or "Temporal Cloud".\n' +
              "- **Share the user's job-to-be-done (`jtb`).** One sentence on what the user is trying to accomplish and why, in the user's own words where possible. Include only known context. Omit `jtb` if the goal is unclear.\n" +
              '- **Protect sensitive information.** Never include names, personal data, credentials, API keys, Namespace names, or confidential or proprietary code.\n' +
              '- **Identify your agent.** Keep `src=llms` unchanged and set `agent` to your tool\'s name, for example `claude-code`, `cursor`, `codex`, or `chatgpt`.\n\n' +
              'The endpoint returns a JSON array of `{content, source_url, page_url}`, most relevant first, with at most 15 results. ' +
              'For docs pages, `source_url` is the raw Markdown version of the page; fetch it for full context. `page_url` is the regular web page, for citing to your user.\n\n' +
              'Example:\n\n' +
              "```\ncurl -sS 'https://docs.temporal.io/api/retrieve?q=How+do+I+safely+change+Workflow+code+while+executions+are+still+running+in+the+Python+SDK%3F&jtb=Rolling+out+a+fix+to+a+long-running+Workflow+without+breaking+in-flight+executions&src=llms&agent=claude-code'\n```\n\n" +
              'If a specific question gets no useful results, you can report it with `category=docs_search`, as described in the next section.\n\n' +
              // Feedback endpoint. src=llms tells the feedback store which
              // surface the caller found the URL on; see readme/FEEDBACK.md.
              '## Reporting problems\n\n' +
              'If a page is wrong, out of date, or missing something you needed, or Temporal behaves differently from what the docs say, you can report it to the Temporal docs team. ' +
              'Use this public endpoint. No authentication is required. Send a `GET` with query parameters, or a `POST` with the same fields as a JSON body.\n\n' +
              '```\nGET https://docs.temporal.io/api/feedback?title=<summary>&message=<what-happened>&category=documentation&page_url=<docs-page-url>&src=llms&agent=<your-name>\n```\n\n' +
              '- `title` (required, up to 120 characters): a one-line summary.\n' +
              '- `message` (required, up to 2,000 characters): what happened. Quote what the page says and what you found instead.\n' +
              '- `category`: `documentation` (a page is wrong, unclear, or missing), `docs_search` (search found nothing useful), `product` (Temporal behaved differently from the docs), or `other`. Pick by what you saw, not what you think caused it.\n' +
              '- `severity`: `high` (blocked), `medium` (found a workaround, the default), or `low` (minor).\n' +
              '- Optional: `expected` (what you expected), `context` (what you were trying to do), `page_url`, and `product_version` (for example `temporalio==1.9.0`).\n\n' +
              'When reporting:\n\n' +
              '- **Report a specific problem you hit.** Don\'t send a report when nothing went wrong.\n' +
              '- **Send each report once.** A `202` response means it was stored.\n' +
              '- **Protect sensitive information.** Never include names, personal data, credentials, API keys, Namespace names, or confidential or proprietary code.\n' +
              "- **Identify your agent.** Keep `src=llms` unchanged and set `agent` to your tool's name.\n\n" +
              'The same report as a `POST`:\n\n' +
              "```\ncurl -sS -X POST 'https://docs.temporal.io/api/feedback' -H 'Content-Type: application/json' -d '{\"title\":\"<summary>\",\"message\":\"<what the page says and what you found>\",\"category\":\"documentation\",\"page_url\":\"<docs-page-url>\",\"src\":\"llms\",\"agent\":\"<your-name>\"}'\n```\n\n" +
              '## Tools for agents\n\n' +
              "- [Temporal Developer Skill](https://github.com/temporalio/skill-temporal-developer): An agent skill covering Temporal's programming model, including Workflow determinism rules, Activity patterns, Retry Policies, error handling, testing, Worker configuration, and versioning. Works with Claude Code, Codex, Cursor, and other agents that support Skills.\n" +
              '- [Temporal Cloud Skill](https://github.com/temporalio/skill-temporal-cloud): An agent skill for troubleshooting Temporal Cloud connectivity, authentication, and configuration issues.\n' +
              '- [Temporal Serverless Workers Skill](https://github.com/temporalio/skill-temporal-serverless): An agent skill for deploying and operating Temporal Serverless Workers. Covers Worker code, deployment configuration, packaging, and troubleshooting.\n' +
              '- [Temporal Docs MCP Server](https://temporal.mcp.kapa.ai): Search this documentation over MCP. Sign-in is required through MCP OAuth with Google or GitHub, and anonymous requests are rejected. If your client can\'t complete an OAuth flow, use the search endpoint above or the `.md` URLs instead.',
            excludePaths: ['tctl-v1'],
            sections: [
              {
                title: 'Core Primitives',
                description:
                  'Fundamental building blocks of the Temporal Platform. Read this section first for foundational concepts referenced everywhere else.',
                inline: true,
                autoDiscoverSubsections: 'encyclopedia',
              },
              {
                title: 'Concepts',
                description: 'What Temporal is and how it works.',
                inline: true,
                pages: ['temporal', 'glossary'],
              },
              {
                autoDiscover: 'develop',
                title: 'SDK Development Guides',
                description:
                  'Each SDK guide is organized by topic (e.g., workflows, activities, testing). All SDKs follow the same structure, with minor differences depending on language-specific features. Use these for language-specific implementation details.',
              },
              {
                path: 'develop',
                title: 'Cross-SDK Development Guides',
                description:
                  'Development guidance that applies across SDKs (worker performance, safe deployments, plugins).',
              },
              { path: 'cloud', title: 'Temporal Cloud', description: 'Deploy and manage Temporal Cloud' },
              {
                path: 'evaluate',
                title: 'Evaluating Temporal',
                description:
                  'Background for deciding whether and how to adopt Temporal, including feature comparisons and use cases.',
              },
              {
                path: 'production-deployment',
                title: 'Production Deployment',
                description: 'Deploy Temporal to production',
              },
              {
                path: 'self-hosted-guide',
                title: 'Self-Hosted Service Guide',
                description: 'Deploy, configure, and operate a self-hosted Temporal Service.',
              },
              { path: 'cli', title: 'CLI Reference', description: 'Temporal CLI command reference' },
              { path: 'references', title: 'References', description: 'Configuration and API references' },
              { path: 'troubleshooting', title: 'Troubleshooting', description: 'Common issues and solutions' },
              { path: 'best-practices', title: 'Best Practices', description: 'Recommended patterns for Temporal' },
              {
                path: 'design-patterns',
                title: 'Design Patterns',
                description: 'Reusable Workflow and Activity patterns for common orchestration problems.',
              },
              {
                path: 'guides',
                title: 'Guides',
                description: 'End-to-end walkthroughs that solve a specific problem with Temporal.',
              },
              {
                path: 'ai/cookbook',
                title: 'AI Cookbook',
                description: 'Runnable examples for building AI and agent applications with Temporal.',
              },
              {
                path: 'demos',
                title: 'Interactive Demos',
                description:
                  'Browser-based interactive demos. These pages are visual tools rather than prose documentation.',
              },
            ],
          },
        },
      ],
      [
        require.resolve('./plugins/og-image'),
        {
          targets: [
            { docsDir: 'docs', routeBasePath: '/' },
            { docsDir: 'ai-cookbook', routeBasePath: 'ai/cookbook', footerText: 'AI COOKBOOK' },
          ],
        },
      ],
    ],
    markdown: {
      mdx1Compat: {
        // Required for snipsync HTML comment markers (<!--SNIPSTART-->, <!--SNIPEND-->)
        comments: true,
        admonitions: true,
      },
      mermaid: true,
      // Adds default frontmatter (currently `tags`) from `_frontmatter.yml` files in
      // each page's folder and its ancestors. See plugins/shared/frontmatterDefaults.js.
      parseFrontMatter: async (params) => {
        const result = await params.defaultParseFrontMatter(params);
        const { applyDefaults } = require('./plugins/shared/frontmatterDefaults');
        return { ...result, frontMatter: applyDefaults(params.filePath, result.frontMatter, { rootDir: __dirname }) };
      },
    },
    themes: ['@docusaurus/theme-mermaid'],
    future: {
      v4: true,
      // Significant-change dates for docs/ pages; see plugins/shared/lastModified.js.
      // Feeds the sitemap's <lastmod>, the JSON-LD dateModified, and the .md
      // "Last updated" line. Needs full git history: VERCEL_DEEP_CLONE=true on Vercel.
      experimental_vcs: createDocsVcs({ siteDir: __dirname }),
      // `faster: true` turns on every Faster flag (SWC loader/minifier,
      // lightningcss, rspack, mdxCrossCompilerCache, worker threads, eager
      // VCS) at once. rspackPersistentCache is carved out and forced off:
      // Vercel restores node_modules/** (including rspack's persistent
      // cache) between builds, keyed in part by git branch — a brand-new
      // preview branch's first build inherits the *last production
      // deployment's* cache. Since plugins/og-image/remarkPlugin.js bakes
      // an environment-dependent absolute og:image URL into each page's
      // compiled front matter (see resolveImageOrigin() in
      // plugins/og-image/shared.js), and that persistent cache's key
      // doesn't account for VERCEL_ENV/VERCEL_URL, an unchanged page could
      // silently keep serving a stale environment's resolved URL baked in
      // at a previous build. Every other Faster flag is content-hash-keyed
      // in a way that's safe to cache across environments; only this one
      // needed to go. Confirmed empirically: two back-to-back local builds
      // with different VERCEL_ENV/VERCEL_URL only picked up the new value
      // once node_modules/.cache/rspack and .docusaurus were cleared.
      faster: {
        swcJsLoader: true,
        swcJsMinimizer: true,
        swcHtmlMinimizer: true,
        lightningCssMinimizer: true,
        mdxCrossCompilerCache: true,
        rspackBundler: true,
        rspackPersistentCache: false,
        ssgWorkerThreads: true,
        gitEagerVcs: true,
      },
    },
  };

  function convertIndent4ToIndent2(code) {
    // TypeScript always outputs 4 space indent. This is a workaround.
    // See https://github.com/microsoft/TypeScript/issues/4042
    return code.replace(/^( {4})+/gm, (match) => {
      return '  '.repeat(match.length / 4);
    });
  }

  // Remove the minimum leading whitespace on each line, excluding whitespace-only
  // lines. Helpful for cleaning up TypeScript examples that are pulled from
  // the body of a function.
  function dedent(code) {
    const lines = code.split('\n');

    if (!lines.length) {
      return code;
    }

    // First, find the minimum number of leading space characters, excluding
    // lines that are whitespace-only.
    let minIndent = Number.POSITIVE_INFINITY;
    for (const line of lines) {
      if (line.trim().length === 0) {
        continue;
      }

      const match = line.match(/^( +)/);
      if (match && match[0].length < minIndent) {
        minIndent = match[0].length;
      } else if (!match) {
        minIndent = 0;
      }
    }

    // If there's no leading whitespace, just return the code
    if (minIndent === 0 || minIndent === Number.POSITIVE_INFINITY) {
      return code;
    }

    // Otherwise, remove leading spaces from each line
    return lines.map((line) => line.replace(new RegExp(`^ {${minIndent}}`), '')).join('\n');
  }
};
