// Internal prototype of a redesigned home page, for discussion only. It isn't
// linked from the site, is left out of the sitemap, and asks search engines
// not to index it. Design: the "Reimagine: home" board in the docs site update
// canvas (Docs UX project).
import React, { useEffect, useRef, useState } from 'react';
import Layout from '@theme/Layout';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import { useHistory } from '@docusaurus/router';
import { usePluginData } from '@docusaurus/useGlobalData';
import { liteClient as algoliasearch } from 'algoliasearch/lite';
import { ALGOLIA_APP_ID, ALGOLIA_SEARCH_API_KEY, ALGOLIA_INDEX_NAME } from '../constants/algolia';
import { SDKS } from '../constants/sdks';
import SdkSvg from '../components/elements/SdkSvgs/SdkSvg';
import { BASE_RELEASE_STAGES } from '../components/elements/ReleaseNoteHeader/releaseStage';
import { loadKapa, openKapa } from '../utils/kapa';
import { trackEvent } from '../utils/analytics';
import {
  sdkLinks,
  readStoredLanguage,
  HOME_SDK_STORAGE_KEY,
  languageFacetFilters,
  hitToResult,
} from '../utils/homeLinks';
import styles from './home-next.module.css';

const searchClient = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_SEARCH_API_KEY);

const SUGGESTED_QUESTIONS = [
  'How do I run my first Workflow?',
  'How do I handle Activity failures?',
  'How do I change a Workflow that is already running?',
  'How do I deploy a Worker to Temporal Cloud?',
  'How do I build a durable AI agent?',
];

// UTC, so the server render and the browser show the same day.
const DATE_FORMAT: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' };

// Top docs pages by views, Nov 12–18, 2026, from Amplitude's "[Custom] Docs Page
// Viewed" event, leaving out the home page and section landing pages. A
// snapshot, refreshed by hand.
const MOST_READ_RANGE = 'Nov 12–18, 2026';
const MOST_READ = [
  { title: 'Temporal Workflow', section: 'Concepts', href: '/workflows' },
  { title: 'Understanding Temporal', section: 'Get started', href: '/evaluate/understanding-temporal' },
  {
    title: 'Set up a local development environment with the Python SDK',
    section: 'Develop',
    href: '/develop/python/set-up-your-local-python',
  },
  { title: 'What is Temporal?', section: 'Concepts', href: '/temporal' },
  { title: 'Deploying a Temporal Service', section: 'Self-hosted', href: '/self-hosted-guide/deployment' },
];

type Update = {
  feature: string;
  stage: string;
  title: string;
  description: string;
  url: string;
  addedAt: string | null;
};
type Result = ReturnType<typeof hitToResult>;

function useStoredLanguage(): [string | null, (id: string | null) => void] {
  const [language, setLanguage] = useState<string | null>(null);
  useEffect(() => {
    try {
      setLanguage(readStoredLanguage(window.localStorage.getItem(HOME_SDK_STORAGE_KEY)));
    } catch {
      // Storage can be blocked; the page works without it.
    }
  }, []);
  const update = (id: string | null) => {
    setLanguage(id);
    try {
      if (id) window.localStorage.setItem(HOME_SDK_STORAGE_KEY, id);
      else window.localStorage.removeItem(HOME_SDK_STORAGE_KEY);
    } catch {
      // Ignore; the choice still applies until the page is reloaded.
    }
  };
  return [language, update];
}

function useSearchResults(query: string, language: string | null): { results: Result[]; status: string } {
  const [results, setResults] = useState<Result[]>([]);
  const [status, setStatus] = useState('idle');
  // Report each query with no matches once per page view, not again when the
  // reader retypes it or changes the SDK.
  const reportedNoResults = useRef(new Set<string>());
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setStatus('idle');
      return undefined;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const response: any = await searchClient.search({
          requests: [
            {
              indexName: ALGOLIA_INDEX_NAME,
              query: q,
              hitsPerPage: 6,
              facetFilters: languageFacetFilters(language),
            },
          ],
        });
        if (cancelled) return;
        const hits = response.results?.[0]?.hits || [];
        setResults(hits.map(hitToResult));
        setStatus(hits.length ? 'results' : 'empty');
        if (!hits.length && !reportedNoResults.current.has(q)) {
          reportedNoResults.current.add(q);
          trackEvent('Search No Results', { query: q, surface: 'home', sdk: language });
        }
      } catch {
        if (!cancelled) setStatus('error');
      }
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, language]);
  return { results, status };
}

function SearchAndAsk({ language }: { language: string | null }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const { results, status } = useSearchResults(query, language);
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const history = useHistory();
  const languageLabel = SDKS.find((sdk) => sdk.id === language)?.label;
  const showPanel = open && status !== 'idle';

  // Close the results when focus or a click lands anywhere outside the search area.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  // Close when focus leaves the box and its results, including tabbing past
  // the last result to the questions the open panel would cover.
  const onBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget as Node | null;
    if (!next || !(inputRef.current?.contains(next) || panelRef.current?.contains(next))) setOpen(false);
  };

  const [askFailed, setAskFailed] = useState(false);
  const ask = (question: string, source: 'input' | 'suggestion') => {
    const q = question.trim();
    if (!q) return;
    setOpen(false);
    setAskFailed(false);
    openKapa({ query: q, submit: true }).then((loaded) => {
      if (!loaded) setAskFailed(true);
      trackEvent('Docs Ask AI Opened', { surface: 'home', source, query: q, widget_loaded: loaded });
    });
  };
  // Start loading the Ask AI widget before the click, as the navbar button does.
  const preloadAsk = () => {
    loadKapa();
  };

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    trackEvent('Docs Home Search Submitted', { query: q, sdk: language });
    history.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && status === 'results') {
      event.preventDefault();
      setOpen(true);
      // Wait a frame so a panel that was closed is visible before moving focus.
      window.requestAnimationFrame(() => listRef.current?.querySelector<HTMLAnchorElement>('a')?.focus());
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  const onListKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    const links = Array.from(listRef.current?.querySelectorAll<HTMLAnchorElement>('a') || []);
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (event.key === 'ArrowDown' && index < links.length - 1) {
      event.preventDefault();
      links[index + 1].focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (index > 0) links[index - 1].focus();
      else inputRef.current?.focus();
    } else if (event.key === 'Escape') {
      setOpen(false);
      inputRef.current?.focus();
    }
  };

  const statusText =
    status === 'results'
      ? `${results.length} matching ${results.length === 1 ? 'page' : 'pages'}. Press the down arrow to browse them.`
      : status === 'empty'
        ? 'No pages match.'
        : status === 'error'
          ? "Search isn't available right now."
          : '';

  return (
    <div className={styles.askWrap} ref={wrapRef} onBlur={onBlur}>
      <form className={styles.ask} role="search" onSubmit={onSubmit}>
        <label htmlFor="home-next-query" className={styles.visuallyHidden}>
          Search the docs or ask a question
        </label>
        <svg
          className={styles.askIcon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref={inputRef}
          id="home-next-query"
          type="search"
          autoComplete="off"
          placeholder="Search the docs or ask a question"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          aria-describedby="home-next-hint"
        />
        <button
          type="submit"
          className={styles.secondaryButton}
          data-amp-track-home-section="search"
          data-amp-track-home-item="search"
        >
          Search
        </button>
        <button
          type="button"
          className={styles.primaryButton}
          onClick={() => ask(query, 'input')}
          onPointerEnter={preloadAsk}
          onFocus={preloadAsk}
          disabled={!query.trim()}
          data-amp-track-home-section="search"
          data-amp-track-home-item="ask"
        >
          Ask AI
        </button>
      </form>
      <p id="home-next-hint" className={styles.askHint}>
        {languageLabel ? `Matches leave out SDK pages for languages other than ${languageLabel}. ` : ''}Press Enter for
        the full results page, which has its own SDK filter, or Ask AI for an answer that links its sources.
      </p>
      <p className={styles.visuallyHidden} role="status">
        {open ? statusText : ''}
      </p>
      {askFailed && (
        <p className={styles.askHint} role="alert">
          Ask AI didn't load. Try again, or check whether a browser extension is blocking it.
        </p>
      )}
      {/* Keep focus in the box during a mouse click on a result. Safari doesn't
          focus clicked links, so the box's blur would otherwise hide the panel
          before the click lands. */}
      <div
        id="home-next-results"
        className={styles.results}
        hidden={!showPanel}
        ref={panelRef}
        onMouseDown={(event) => event.preventDefault()}
      >
        {status === 'results' && (
          <ul ref={listRef} onKeyDown={onListKeyDown} aria-label="Matching pages">
            {results.map((result, index) => {
              const content = (
                <>
                  <span className={styles.resultPage}>{result.page}</span>
                  {result.heading && <span className={styles.resultHeading}>{result.heading}</span>}
                </>
              );
              const onClick = () => {
                setOpen(false);
                trackEvent('Search Result Clicked', {
                  objectID: result.id,
                  url: result.url,
                  surface: 'home',
                  position: index + 1,
                });
              };
              return (
                <li key={result.id}>
                  {result.external ? (
                    <a href={result.href} onClick={onClick}>
                      {content}
                    </a>
                  ) : (
                    <Link to={result.href} onClick={onClick}>
                      {content}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {status === 'empty' && <p className={styles.resultsNote}>No pages match. Try Ask AI instead.</p>}
        {status === 'error' && <p className={styles.resultsNote}>Search isn't available right now. Try Ask AI.</p>}
      </div>
      <div className={styles.chips}>
        {SUGGESTED_QUESTIONS.map((question) => (
          <button
            key={question}
            type="button"
            className={styles.chip}
            onClick={() => ask(question, 'suggestion')}
            onPointerEnter={preloadAsk}
            onFocus={preloadAsk}
            data-amp-track-home-section="search"
            data-amp-track-home-item="suggested-question"
          >
            {question}
          </button>
        ))}
      </div>
    </div>
  );
}

function LanguagePicker({ language, onChange }: { language: string | null; onChange: (id: string | null) => void }) {
  return (
    <div className={styles.languages} role="group" aria-labelledby="home-next-language-label">
      <span id="home-next-language-label" className={styles.languagesLabel}>
        Show guides for
      </span>
      {SDKS.map((sdk) => (
        <button
          key={sdk.id}
          type="button"
          className={styles.language}
          aria-pressed={language === sdk.id}
          onClick={() => onChange(language === sdk.id ? null : sdk.id)}
          data-amp-track-home-section="sdk-picker"
          data-amp-track-home-item={sdk.id}
        >
          <span className={styles.languageLogo} aria-hidden="true">
            <SdkSvg name={sdk.blockName} title="" />
          </span>
          {sdk.label}
        </button>
      ))}
    </div>
  );
}

type PathCardProps = {
  section: string;
  eyebrow: string;
  title: string;
  children: React.ReactNode;
  // `item` names the link for analytics and stays the same when the label or
  // href changes with the chosen SDK.
  links: { item: string; label: string; href: string }[];
};

function PathCard({ section, eyebrow, title, children, links }: PathCardProps) {
  return (
    <section className={styles.path}>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h2 className={styles.pathTitle}>{title}</h2>
      <p className={styles.pathText}>{children}</p>
      <ul className={styles.pathLinks}>
        {links.map((link) => (
          <li key={link.item}>
            <Link to={link.href} data-amp-track-home-section={section} data-amp-track-home-item={link.item}>
              {link.label}
              <span aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function HomeNext() {
  const [language, setLanguage] = useStoredLanguage();
  const sdk = SDKS.find((item) => item.id === language);
  const links = sdkLinks(language);
  const { updates = [] } = usePluginData('release-updates') as { updates?: Update[] };

  return (
    <Layout title="Home (prototype)" description="Internal prototype of a redesigned docs home page.">
      <Head>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <main className={styles.page}>
        <p className={styles.prototypeNote}>Internal prototype of a new home page. Not linked from the site.</p>

        <section className={styles.hero}>
          <h1 className={styles.title}>Build applications that never fail</h1>
          <p className={styles.subtitle}>
            Temporal is an open source platform for building reliable applications. After a crash, network failure, or
            outage, your code resumes exactly where it left off, seconds or years later, so order fulfillment, payments,
            onboarding, and AI agents never fail or disappear.
          </p>
          <SearchAndAsk language={language} />
          <LanguagePicker language={language} onChange={setLanguage} />
        </section>

        <div className={styles.paths}>
          <PathCard
            section="path-new"
            eyebrow="New to Temporal"
            title="Learn the model"
            links={[
              { item: 'quickstart', label: sdk ? `${sdk.label} quickstart` : 'Quickstarts', href: links.quickstart },
              {
                item: 'understanding-temporal',
                label: 'Understanding Temporal',
                href: '/evaluate/understanding-temporal',
              },
              { item: 'courses', label: 'Free courses', href: 'https://learn.temporal.io/courses/' },
            ]}
          >
            Run a Workflow locally, then see how it survives a crash.
          </PathCard>
          <PathCard
            section="path-build"
            eyebrow="Building"
            title={sdk ? `Write Workflows in ${sdk.label}` : 'Write Workflows'}
            links={[
              { item: 'guide', label: sdk ? `${sdk.label} developer guide` : 'Developer guides', href: links.guide },
              {
                item: 'timeouts',
                label: sdk ? 'Activity timeouts' : 'Detecting Activity failures',
                href: links.timeouts,
              },
              { item: 'design-patterns', label: 'Design patterns', href: '/design-patterns' },
              { item: 'code-exchange', label: 'Code Exchange', href: 'https://temporal.io/code-exchange' },
            ]}
          >
            {sdk
              ? `How-to guides for the ${sdk.label} SDK.`
              : 'How-to guides for each SDK. Choose your SDK to go straight to its guide.'}
          </PathCard>
          <PathCard
            section="path-production"
            eyebrow="In production"
            title="Deploy and operate"
            links={[
              { item: 'deploy', label: 'Deploy to production', href: '/production-deployment' },
              { item: 'cloud', label: 'Temporal Cloud', href: '/cloud' },
              { item: 'troubleshooting', label: 'Troubleshooting', href: '/troubleshooting' },
            ]}
          >
            Run Workers, choose Temporal Cloud or self-hosted, and fix what breaks.
          </PathCard>
        </div>

        <div className={styles.lists}>
          <section>
            <h2 className={styles.sectionTitle}>Most read</h2>
            <p className={styles.sectionNote}>Top pages by views, {MOST_READ_RANGE}</p>
            <ol className={styles.card}>
              {MOST_READ.map((page, index) => (
                <li key={page.href} className={styles.mostRead}>
                  <span className={styles.rank} aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <Link to={page.href} data-amp-track-home-section="most-read" data-amp-track-home-item={page.href}>
                    {page.title}
                  </Link>
                  <span className={styles.mostReadSection}>{page.section}</span>
                </li>
              ))}
            </ol>
          </section>
          <section>
            <h2 className={styles.sectionTitle}>Recent updates</h2>
            <ul className={styles.card}>
              {updates.map((update) => {
                const stage = BASE_RELEASE_STAGES[update.stage];
                return (
                  <li key={update.feature} className={styles.update}>
                    <Link
                      to={stage?.descriptionLink || '/evaluate/product-release-stages'}
                      className={styles.stage}
                      data-stage={update.stage}
                      data-amp-track-home-section="recent-updates"
                      data-amp-track-home-item={`stage:${update.feature}`}
                    >
                      {stage?.label || update.stage}
                    </Link>
                    <Link
                      to={update.url}
                      className={styles.updateTitle}
                      data-amp-track-home-section="recent-updates"
                      data-amp-track-home-item={update.feature}
                    >
                      {update.title}
                    </Link>
                    <p className={styles.updateText}>{update.description}</p>
                    {update.addedAt && (
                      <p className={styles.updateDate}>
                        Marked {stage?.label || update.stage} in the docs on{' '}
                        <time dateTime={update.addedAt}>
                          {new Date(update.addedAt).toLocaleDateString('en-US', DATE_FORMAT)}
                        </time>
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
            <a
              className={styles.more}
              href="https://temporal.io/change-log"
              data-amp-track-home-section="recent-updates"
              data-amp-track-home-item="changelog"
            >
              See the full changelog <span aria-hidden="true">→</span>
            </a>
          </section>
        </div>

        <div className={styles.community}>
          <a href="https://temporal.io/slack" data-amp-track-home-section="community" data-amp-track-home-item="slack">
            <strong>Slack community</strong>
            <span>Ask other Temporal developers.</span>
          </a>
          <a
            href="https://community.temporal.io"
            data-amp-track-home-section="community"
            data-amp-track-home-item="forum"
          >
            <strong>Developer forum</strong>
            <span>Search questions that already have answers.</span>
          </a>
          <Link to="/with-ai" data-amp-track-home-section="community" data-amp-track-home-item="with-ai">
            <strong>Develop with AI</strong>
            <span>llms.txt, Markdown pages, and the docs MCP server.</span>
          </Link>
        </div>
      </main>
    </Layout>
  );
}
