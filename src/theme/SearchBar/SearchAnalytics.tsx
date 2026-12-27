import React, { createContext, useContext, useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { hasDocsAnalyticsConsent, trackEvent } from '../../utils/analytics';
import { isSymbolQuery } from './searchSymbol';

type Surface = 'modal' | 'page';
type Session = {
  id: string;
  startedAt: number;
  queryNumber: number;
  resultSet: number;
  lastQuery?: string;
  clicked: boolean;
};
type Results = { query: string; languages: string[] };
type SearchAnalytics = {
  observeResults: (query: string, languages: string[], settled: boolean) => (() => void) | undefined;
  clickProperties: (link: HTMLAnchorElement) => Record<string, unknown> | undefined;
  filterChanged: (languages: string[], action: 'select' | 'deselect' | 'clear', language?: string) => void;
  moreResults: (language: string, action: 'expand' | 'open_search_page') => void;
  continueInSearchPage: (query: string) => void;
};

const AnalyticsContext = createContext<SearchAnalytics | null>(null);
const HANDOFF_KEY = 'temporal-docs-search-analytics-handoff';
const RESULTS_PAUSE_MS = 600;

function takeHandoff(): Session | undefined {
  try {
    const value = sessionStorage.getItem(HANDOFF_KEY);
    sessionStorage.removeItem(HANDOFF_KEY);
    if (!value) return;
    const { query, expires, session } = JSON.parse(value);
    if (session?.id && expires > Date.now() && new URLSearchParams(window.location.search).get('q') === query) {
      return session;
    }
  } catch {
    // Blocked or unavailable storage must leave the search usable.
  }
}

export function SearchAnalyticsProvider({
  surface,
  enabled,
  root,
  children,
}: {
  surface: Surface;
  enabled: boolean;
  root: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  const sessionRef = useRef<Session | undefined>(undefined);
  const pending = useRef<Results | undefined>(undefined);
  const lastShown = useRef<Results | undefined>(undefined);

  const analytics = useMemo<SearchAnalytics>(() => {
    const getSession = () => {
      if (!enabled || !hasDocsAnalyticsConsent()) return;
      if (!sessionRef.current) {
        const handoff = surface === 'page' ? takeHandoff() : undefined;
        sessionRef.current = handoff ?? {
          id: window.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2),
          startedAt: Date.now(),
          queryNumber: 0,
          resultSet: 0,
          clicked: false,
        };
      }
      return sessionRef.current;
    };
    const getHits = () => Array.from(root.current?.querySelectorAll<HTMLAnchorElement>('a[data-search-hit-id]') ?? []);
    const properties = (session: Session) => ({
      search_id: session.id,
      surface,
      query_kind: session.lastQuery ? (isSymbolQuery(session.lastQuery) ? 'symbol' : 'text') : undefined,
      query_number: session.queryNumber || undefined,
      result_set: session.resultSet || undefined,
    });

    const reportResults = (session: Session) => {
      const results = pending.current;
      if (!results) return;
      if (
        lastShown.current?.query === results.query &&
        lastShown.current.languages.join(',') === results.languages.join(',')
      ) {
        return;
      }
      const hits = getHits();
      const sdkHits = hits.filter((hit) => hit.dataset.sdkReferenceLanguage);
      const languagesFor = (links: HTMLAnchorElement[]) => [
        ...new Set(links.map((hit) => hit.dataset.sdkReferenceLanguage)),
      ];

      if (session.lastQuery !== results.query) session.queryNumber++;
      session.lastQuery = results.query;
      session.resultSet++;
      lastShown.current = results;
      trackEvent('Docs Search Results Shown', {
        ...properties(session),
        selected_sdk_languages: results.languages,
        docs_results_shown: hits.length - sdkHits.length,
        sdk_results_shown: sdkHits.length,
        sdk_languages_shown: languagesFor(sdkHits),
        promoted_sdk_languages: languagesFor(sdkHits.filter((hit) => hit.dataset.sdkReferencePromoted === 'true')),
      });
    };

    return {
      observeResults(query, languages, settled) {
        const normalized = query.trim().replace(/\s+/g, ' ').toLowerCase();
        if (!normalized) {
          lastShown.current = undefined;
          return;
        }
        if (!getSession() || !settled) return;
        const results = { query: normalized, languages: [...languages].sort() };
        pending.current = results;
        const timer = window.setTimeout(() => {
          const session = getSession();
          if (session) reportResults(session);
        }, RESULTS_PAUSE_MS);
        return () => {
          window.clearTimeout(timer);
          if (pending.current === results) pending.current = undefined;
        };
      },
      clickProperties(link) {
        const session = getSession();
        if (!session) return;
        reportResults(session);
        const displayedPosition = getHits().indexOf(link) + 1;
        const sdkLanguage = link.dataset.sdkReferenceLanguage;
        const firstClick = !session.clicked;
        session.clicked = true;
        return {
          ...properties(session),
          result_type: sdkLanguage ? 'sdk_reference' : 'docs',
          sdk_language: sdkLanguage,
          displayed_position: displayedPosition || undefined,
          promoted: sdkLanguage ? link.dataset.sdkReferencePromoted === 'true' : undefined,
          first_click: firstClick,
          elapsed_ms: Math.max(0, Date.now() - session.startedAt),
        };
      },
      filterChanged(languages, action, language) {
        const session = getSession();
        if (!session) return;
        reportResults(session);
        trackEvent('Docs Search SDK Filter Changed', {
          ...properties(session),
          action,
          sdk_language: language,
          selected_sdk_languages: languages,
        });
      },
      moreResults(language, action) {
        const session = getSession();
        if (!session) return;
        reportResults(session);
        trackEvent('Docs Search More SDK Results Clicked', { ...properties(session), sdk_language: language, action });
      },
      continueInSearchPage(query) {
        const session = getSession();
        if (!session) return;
        reportResults(session);
        try {
          sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({ query, session, expires: Date.now() + 60_000 }));
        } catch {
          // Correlation across navigation is best effort.
        }
      },
    };
  }, [enabled, root, surface]);

  return <AnalyticsContext.Provider value={analytics}>{children}</AnalyticsContext.Provider>;
}

export function useSearchAnalytics() {
  return useContext(AnalyticsContext);
}

export function useSearchResultsAnalytics(query: string, selectedLanguages: string[], settled: boolean) {
  const analytics = useSearchAnalytics();
  useEffect(
    () => analytics?.observeResults(query, selectedLanguages, settled),
    [analytics, query, selectedLanguages, settled]
  );
}
