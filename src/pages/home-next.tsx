// Internal prototype of a redesigned home page, for discussion only. It isn't
// linked from the site, is left out of the sitemap, and asks search engines
// not to index it. Design: canvas board "4a · Reimagine: home".
import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { openKapa } from '../utils/kapa';
import {
  HOME_LANGUAGE_STORAGE_KEY,
  sdkLinks,
  readStoredLanguage,
  languageFacetFilters,
  hitToResult,
} from '../components/HomeNext/links';
import styles from './home-next.module.css';

const searchClient = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_SEARCH_API_KEY);

const SUGGESTED_QUESTIONS = [
  'How do I run my first Workflow?',
  'How do I handle Activity failures?',
  'How do I change a Workflow that is already running?',
  'How do I deploy a Worker to Temporal Cloud?',
  'How do I build a durable AI agent?',
];

// Top docs pages by views, Nov 12–18, 2026 (Amplitude, Docs Page Viewed),
// leaving out the home page and section landing pages. A snapshot.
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

type Update = { feature: string; stage: string; title: string; description: string; url: string };
type Result = ReturnType<typeof hitToResult>;

function useStoredLanguage(): [string | null, (id: string | null) => void] {
  const [language, setLanguage] = useState<string | null>(null);
  useEffect(() => {
    try {
      setLanguage(readStoredLanguage(window.localStorage.getItem(HOME_LANGUAGE_STORAGE_KEY)));
    } catch {
      // Storage can be blocked; the page works without it.
    }
  }, []);
  const update = (id: string | null) => {
    setLanguage(id);
    try {
      if (id) window.localStorage.setItem(HOME_LANGUAGE_STORAGE_KEY, id);
      else window.localStorage.removeItem(HOME_LANGUAGE_STORAGE_KEY);
    } catch {
      // Ignore; the choice still applies until the page is reloaded.
    }
  };
  return [language, update];
}

function useSearchResults(query: string, language: string | null): { results: Result[]; status: string } {
  const [results, setResults] = useState<Result[]>([]);
  const [status, setStatus] = useState('idle');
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
  const listRef = useRef<HTMLUListElement>(null);
  const history = useHistory();
  const languageLabel = SDKS.find((sdk) => sdk.id === language)?.label;

  const ask = (question: string) => {
    if (!question.trim()) return;
    setOpen(false);
    openKapa({ query: question.trim(), submit: true });
  };

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (q) history.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && results.length) {
      event.preventDefault();
      listRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();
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
      else document.getElementById('home-next-query')?.focus();
    } else if (event.key === 'Escape') {
      setOpen(false);
      document.getElementById('home-next-query')?.focus();
    }
  };

  const showPanel = open && status !== 'idle';

  return (
    <div className={styles.askWrap}>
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
          aria-controls="home-next-results"
          aria-describedby="home-next-hint"
        />
        <button type="submit" className={styles.secondaryButton} data-amp-track-home-next="search">
          Search
        </button>
        <button
          type="button"
          className={styles.primaryButton}
          onClick={() => ask(query)}
          disabled={!query.trim()}
          data-amp-track-home-next="ask"
        >
          Ask AI
        </button>
      </form>
      <p id="home-next-hint" className={styles.askHint}>
        {languageLabel ? `Matches below skip other languages' SDK pages. ` : ''}Press Enter for the full results page,
        or Ask AI for an answer that links its sources.
      </p>
      <div id="home-next-results" className={styles.results} hidden={!showPanel} aria-live="polite">
        {status === 'results' && (
          <ul ref={listRef} onKeyDown={onListKeyDown}>
            {results.map((result) => (
              <li key={result.id}>
                <a href={result.href} data-amp-track-home-next="search-result">
                  <span className={styles.resultPage}>{result.page}</span>
                  {result.heading && <span className={styles.resultHeading}>{result.heading}</span>}
                </a>
              </li>
            ))}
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
            onClick={() => ask(question)}
            data-amp-track-home-next="suggested-question"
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
        Your language
      </span>
      {SDKS.map((sdk) => (
        <button
          key={sdk.id}
          type="button"
          className={styles.language}
          aria-pressed={language === sdk.id}
          onClick={() => onChange(language === sdk.id ? null : sdk.id)}
          data-amp-track-home-next="language"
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
  eyebrow: string;
  title: string;
  children: React.ReactNode;
  links: { label: string; href: string }[];
};

function PathCard({ eyebrow, title, children, links }: PathCardProps) {
  return (
    <section className={styles.path}>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h2 className={styles.pathTitle}>{title}</h2>
      <p className={styles.pathText}>{children}</p>
      <ul className={styles.pathLinks}>
        {links.map((link) => (
          <li key={link.href}>
            <Link to={link.href} data-amp-track-home-next="path-card">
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
  const links = useMemo(() => sdkLinks(language), [language]);
  const { updates = [] } = (usePluginData('release-updates') as { updates?: Update[] }) || {};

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
            Temporal is an open-source platform for building reliable applications. After a crash, network failure,
            or outage, your code resumes exactly where it left off, seconds or years later, so order fulfillment,
            payments, onboarding, and AI agents never fail or disappear.
          </p>
          <SearchAndAsk language={language} />
          <LanguagePicker language={language} onChange={setLanguage} />
        </section>

        <div className={styles.paths}>
          <PathCard
            eyebrow="New to Temporal"
            title="Learn the model"
            links={[
              { label: sdk ? `${sdk.label} quickstart` : 'Quickstarts', href: links.quickstart },
              { label: 'Understanding Temporal', href: '/evaluate/understanding-temporal' },
              { label: 'Free courses', href: 'https://learn.temporal.io/courses/' },
            ]}
          >
            Run a Workflow locally, then see how it survives a crash.
          </PathCard>
          <PathCard
            eyebrow="Building"
            title={sdk ? `Write Workflows in ${sdk.label}` : 'Write Workflows'}
            links={[
              { label: sdk ? `${sdk.label} developer guide` : 'Developer guides', href: links.guide },
              { label: sdk ? 'Activity timeouts' : 'Detecting Activity failures', href: links.timeouts },
              { label: 'Design patterns', href: '/design-patterns' },
              { label: 'Code Exchange', href: 'https://temporal.io/code-exchange' },
            ]}
          >
            {sdk
              ? `Task guides for the ${sdk.label} SDK.`
              : 'Task guides for each SDK. Pick your language above to go straight to yours.'}
          </PathCard>
          <PathCard
            eyebrow="In production"
            title="Deploy and operate"
            links={[
              { label: 'Deploy to production', href: '/production-deployment' },
              { label: 'Temporal Cloud', href: '/cloud' },
              { label: 'Troubleshooting', href: '/troubleshooting' },
            ]}
          >
            Run Workers, choose Temporal Cloud or self-hosted, and fix what breaks.
          </PathCard>
        </div>

        <div className={styles.lists}>
          <section>
            <h2 className={styles.sectionTitle}>Most read this week</h2>
            <ol className={styles.card}>
              {MOST_READ.map((page, index) => (
                <li key={page.href} className={styles.mostRead}>
                  <span className={styles.rank} aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <Link to={page.href} data-amp-track-home-next="most-read">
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
                    <Link to={stage?.descriptionLink || '/evaluate/product-release-stages'} className={styles.stage}>
                      {stage?.label || update.stage}
                    </Link>
                    <Link to={update.url} className={styles.updateTitle} data-amp-track-home-next="recent-update">
                      {update.title}
                    </Link>
                    <p className={styles.updateText}>{update.description}</p>
                  </li>
                );
              })}
            </ul>
            <a className={styles.more} href="https://temporal.io/change-log" data-amp-track-home-next="changelog">
              See the full changelog <span aria-hidden="true">→</span>
            </a>
          </section>
        </div>

        <div className={styles.community}>
          <a href="https://temporal.io/slack" data-amp-track-home-next="community">
            <strong>Slack community</strong>
            <span>Ask other Temporal developers.</span>
          </a>
          <a href="https://community.temporal.io" data-amp-track-home-next="community">
            <strong>Developer forum</strong>
            <span>Search questions that already have answers.</span>
          </a>
          <Link to="/with-ai" data-amp-track-home-next="community">
            <strong>Develop with AI</strong>
            <span>llms.txt, Markdown pages, and the docs MCP server.</span>
          </Link>
        </div>
      </main>
    </Layout>
  );
}
