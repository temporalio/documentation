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
import ReactMarkdown from 'react-markdown';
import { loadKapa, openKapa } from '../utils/kapa';
import { answerLink, rateAnswer, requestAnswer } from '../utils/homeChat';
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

type Source = { title: string; url: string; external: boolean };
type Turn = {
  question: string;
  answer: string;
  sources: Source[];
  linkAllowlist: string[];
  status: 'streaming' | 'done' | 'error';
  error: string | null;
  questionAnswerId: string | null;
  rating: 'upvote' | 'downvote' | null;
  // Whether Kapa has accepted the rating, so thanks are said only after it has.
  ratingSaved: boolean;
  ratingFailed: boolean;
};
type AskSource = 'input' | 'suggestion' | 'follow-up';

// Production has no /api/home-chat (see readme/HOME-CHAT.md), so there the
// page opens the Kapa widget, which answers on docs.temporal.io.
function usesWidget(): boolean {
  return typeof window !== 'undefined' && window.location.hostname === 'docs.temporal.io';
}

// One Ask AI conversation, answered on the page through /api/home-chat instead
// of in the Kapa widget. A question from the search box or a suggestion starts
// a new conversation; a follow-up continues the current one in Kapa's thread.
function useConversation(language: string | null) {
  const [turns, setTurns] = useState<Turn[]>([]);
  // Counts conversations, so the panel can move focus to each new one.
  const [conversation, setConversation] = useState(0);
  const [threadId, setThreadId] = useState<string | null>(null);
  // The same thread ID for callbacks that outlive a render.
  const threadRef = useRef<string | null>(null);
  const inFlight = useRef<AbortController | null>(null);
  // How many turns the conversation has, kept outside state so a new turn
  // knows its index before React renders it.
  const turnCount = useRef(0);
  const ratingsSent = useRef(new Set<string>());
  // On docs.temporal.io: whether the Kapa widget failed to load.
  const [widgetFailed, setWidgetFailed] = useState(false);

  useEffect(() => () => inFlight.current?.abort(), []);

  const setThread = (id: string | null) => {
    threadRef.current = id;
    setThreadId(id);
  };

  const update = (index: number, change: (turn: Turn) => Partial<Turn>) =>
    setTurns((current) => current.map((turn, i) => (i === index ? { ...turn, ...change(turn) } : turn)));

  const ask = (question: string, source: AskSource) => {
    const query = question.trim();
    if (!query) return;

    if (usesWidget()) {
      setWidgetFailed(false);
      openKapa({ query, submit: true }).then((loaded: boolean) => {
        if (!loaded) setWidgetFailed(true);
        trackEvent('Docs Ask AI Opened', { surface: 'home', source, query, widget_loaded: loaded });
      });
      return;
    }

    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;

    const followup = source === 'follow-up' && threadRef.current !== null;
    const threadForRequest = followup ? threadRef.current : null;
    if (!followup) {
      setThread(null);
      setConversation((n) => n + 1);
    }
    const turn: Turn = {
      question: query,
      answer: '',
      sources: [],
      linkAllowlist: [],
      status: 'streaming',
      error: null,
      questionAnswerId: null,
      rating: null,
      ratingSaved: false,
      ratingFailed: false,
    };
    const index = followup ? turnCount.current : 0;
    turnCount.current = index + 1;
    setTurns((current) => (followup ? [...current, turn] : [turn]));
    const started = Date.now();
    trackEvent('Docs Home Answer Requested', { query, source, sdk: language, followup });

    let sourceCount = 0;
    let outcome = 'cut-off';
    requestAnswer({
      query,
      threadId: threadForRequest,
      signal: controller.signal,
      onEvent: (event: any) => {
        // A replaced question's last events must not land on the new one.
        if (controller.signal.aborted) return;
        if (event.type === 'sources') {
          sourceCount = event.sources.length;
          update(index, () => ({ sources: event.sources, linkAllowlist: event.link_allowlist || [] }));
        } else if (event.type === 'text') {
          update(index, (t) => ({ answer: t.answer + event.text }));
        } else if (event.type === 'done') {
          outcome = 'done';
          if (event.thread_id) setThread(event.thread_id);
          update(index, () => ({ status: 'done', questionAnswerId: event.question_answer_id }));
        } else if (event.type === 'error') {
          outcome = 'error';
          update(index, () => ({ status: 'error', error: event.message }));
        }
      },
    })
      .then(() => {
        if (outcome === 'cut-off' && !controller.signal.aborted) {
          update(index, () => ({ status: 'error', error: 'The answer was cut off. Try again.' }));
        }
      })
      .catch((error: any) => {
        if (controller.signal.aborted) {
          outcome = 'cancelled';
          return;
        }
        outcome = error?.status ? `http-${error.status}` : 'network';
        // Kapa won't continue this thread, so stop offering follow-ups.
        if (error?.status === 409) setThread(null);
        update(index, () => ({
          status: 'error',
          error: error?.status ? error.message : "Ask AI couldn't be reached. Check your connection and try again.",
        }));
      })
      .finally(() => {
        trackEvent('Docs Home Answer Finished', {
          outcome,
          followup,
          source_count: sourceCount,
          duration_ms: Date.now() - started,
        });
      });
  };

  // Ratings are matched by the answer's ID, not its position, so a rating that
  // fails after the reader starts another conversation changes nothing there.
  const setRating = (questionAnswerId: string, change: Pick<Turn, 'rating' | 'ratingSaved' | 'ratingFailed'>) =>
    setTurns((current) =>
      current.map((turn) => (turn.questionAnswerId === questionAnswerId ? { ...turn, ...change } : turn))
    );

  const rate = (questionAnswerId: string, reaction: 'upvote' | 'downvote') => {
    if (ratingsSent.current.has(questionAnswerId)) return;
    ratingsSent.current.add(questionAnswerId);
    setRating(questionAnswerId, { rating: reaction, ratingSaved: false, ratingFailed: false });
    rateAnswer(questionAnswerId, reaction).then((saved: boolean) => {
      trackEvent('Docs Home Answer Rated', { reaction, question_answer_id: questionAnswerId, saved });
      if (saved) {
        setRating(questionAnswerId, { rating: reaction, ratingSaved: true, ratingFailed: false });
      } else {
        ratingsSent.current.delete(questionAnswerId);
        setRating(questionAnswerId, { rating: null, ratingSaved: false, ratingFailed: true });
      }
    });
  };

  const reset = () => {
    inFlight.current?.abort();
    setThread(null);
    turnCount.current = 0;
    setTurns([]);
  };

  // Start loading the widget before the click, as the navbar button does,
  // only where the page uses it.
  const preload = () => {
    if (usesWidget()) loadKapa();
  };

  return { turns, conversation, ask, rate, reset, preload, widgetFailed, canFollowUp: threadId !== null };
}

function AnswerMarkdown({ text, allowlist }: { text: string; allowlist: string[] }) {
  return (
    <ReactMarkdown
      components={{
        a: ({ href, children }) => {
          const link = answerLink(href, allowlist);
          if (!link) return <>{children}</>;
          return link.external ? (
            <a href={link.href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ) : (
            <Link to={link.href}>{children}</Link>
          );
        },
        // Images in an answer would load from any host, so they're left out.
        img: () => null,
      }}
    >
      {text}
    </ReactMarkdown>
  );
}

type AnswerPanelProps = {
  conversation: ReturnType<typeof useConversation>;
  // Called after Close, so focus can go back to the search box.
  onClose: () => void;
};

function AnswerPanel({ conversation, onClose }: AnswerPanelProps) {
  const { turns, ask, rate, reset, canFollowUp } = conversation;
  const [followUp, setFollowUp] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Move focus to the answer when a new conversation starts, so keyboard and
  // screen reader users land on it.
  useEffect(() => {
    if (conversation.conversation > 0) headingRef.current?.focus();
  }, [conversation.conversation]);

  // When Kapa won't continue a thread, the follow-up form goes away. If focus
  // was in it, it would fall to the page, so move it to the answer instead.
  useEffect(() => {
    if (!canFollowUp && (document.activeElement === document.body || !document.activeElement)) {
      headingRef.current?.focus();
    }
  }, [canFollowUp]);

  if (!turns.length) return null;
  const last = turns[turns.length - 1];
  const busy = last.status === 'streaming';

  return (
    <section className={styles.answerPanel} aria-labelledby="home-next-answer-heading">
      <div className={styles.answerHeader}>
        <h2 id="home-next-answer-heading" tabIndex={-1} ref={headingRef} className={styles.answerTitle}>
          Ask AI
        </h2>
        <button
          type="button"
          className={styles.textButton}
          onClick={() => {
            reset();
            onClose();
          }}
          data-amp-track-home-section="answer"
          data-amp-track-home-item="close"
        >
          Close
        </button>
      </div>
      {/* Errors are announced by their own alert, so they're left out here. */}
      <p className={styles.visuallyHidden} role="status">
        {busy ? 'Writing an answer.' : last.status === 'done' ? 'Answer ready.' : ''}
      </p>
      {turns.map((turn, index) => (
        <article key={index} className={styles.turn} aria-busy={turn.status === 'streaming'}>
          <p className={styles.turnQuestion}>{turn.question}</p>
          {turn.answer ? (
            <div className={styles.turnAnswer}>
              <AnswerMarkdown text={turn.answer} allowlist={turn.linkAllowlist} />
            </div>
          ) : (
            turn.status === 'streaming' && <p className={styles.turnPending}>Looking through the docs…</p>
          )}
          {turn.status === 'error' && (
            <p className={styles.turnError} role="alert">
              {turn.error}
            </p>
          )}
          {turn.sources.length > 0 && (turn.status !== 'streaming' || turn.answer) && (
            <div className={styles.turnSources}>
              <h3>Sources</h3>
              <ol>
                {turn.sources.map((source, position) => {
                  const props = {
                    onClick: () =>
                      trackEvent('Docs Home Answer Source Clicked', {
                        url: source.url,
                        position: position + 1,
                        turn: index + 1,
                      }),
                    'data-amp-track-home-section': 'answer',
                    'data-amp-track-home-item': 'source',
                  };
                  return (
                    <li key={source.url}>
                      {source.external ? (
                        <a href={source.url} target="_blank" rel="noopener noreferrer" {...props}>
                          {source.title}
                        </a>
                      ) : (
                        <Link to={source.url} {...props}>
                          {source.title}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
          {turn.status === 'done' && turn.questionAnswerId && (
            <div className={styles.turnRating}>
              <span id={`home-next-rate-${index}`}>Was this helpful?</span>
              {(['upvote', 'downvote'] as const).map((reaction) => (
                // aria-disabled rather than disabled, so the button keeps focus
                // after the click.
                <button
                  key={reaction}
                  type="button"
                  className={styles.secondaryButton}
                  aria-pressed={turn.rating === reaction}
                  aria-describedby={`home-next-rate-${index}`}
                  aria-disabled={turn.rating !== null}
                  onClick={() => {
                    if (turn.rating === null) rate(turn.questionAnswerId as string, reaction);
                  }}
                  data-amp-track-home-section="answer"
                  data-amp-track-home-item={reaction}
                >
                  {reaction === 'upvote' ? 'Yes' : 'No'}
                </button>
              ))}
              <span role="status">
                {turn.ratingSaved
                  ? 'Thanks for rating this answer.'
                  : turn.ratingFailed
                    ? "Your rating wasn't saved. Try again."
                    : ''}
              </span>
            </div>
          )}
        </article>
      ))}
      {/* The form stays while an answer streams, so focus stays in it after a
          follow-up is sent. */}
      {canFollowUp && (
        <form
          className={styles.followUp}
          onSubmit={(event) => {
            event.preventDefault();
            if (busy || !followUp.trim()) return;
            ask(followUp, 'follow-up');
            setFollowUp('');
          }}
        >
          <label htmlFor="home-next-followup" className={styles.visuallyHidden}>
            Ask a follow-up question
          </label>
          <input
            id="home-next-followup"
            type="text"
            autoComplete="off"
            maxLength={500}
            placeholder="Ask a follow-up question"
            value={followUp}
            onChange={(event) => setFollowUp(event.target.value)}
          />
          <button
            type="submit"
            className={styles.primaryButton}
            // aria-disabled rather than disabled, so the button keeps focus
            // after it sends a follow-up.
            aria-disabled={busy || !followUp.trim()}
            data-amp-track-home-section="answer"
            data-amp-track-home-item="follow-up"
          >
            Ask
          </button>
        </form>
      )}
      <p className={styles.answerNote}>
        Answers are written by AI from Temporal's docs and other public sources, and can be wrong. Check the sources
        before you rely on an answer.
      </p>
    </section>
  );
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

  const conversation = useConversation(language);
  const ask = (question: string, source: 'input' | 'suggestion') => {
    setOpen(false);
    conversation.ask(question, source);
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
          maxLength={500}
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
          onPointerEnter={conversation.preload}
          onFocus={conversation.preload}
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
      {conversation.widgetFailed && (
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
            onPointerEnter={conversation.preload}
            onFocus={conversation.preload}
            data-amp-track-home-section="search"
            data-amp-track-home-item="suggested-question"
          >
            {question}
          </button>
        ))}
      </div>
      <AnswerPanel conversation={conversation} onClose={() => inputRef.current?.focus()} />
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
