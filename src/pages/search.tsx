import React, { useEffect, useState, useRef, useCallback } from 'react';
import Layout from '@theme/Layout';
import { useLocation, useHistory } from '@docusaurus/router';
import { InstantSearch, useInfiniteHits, useSearchBox, useStats, Highlight, Configure } from 'react-instantsearch';
import { liteClient as algoliasearch } from 'algoliasearch/lite';
import aa from '../theme/SearchBar/algoliaInsights';
import { useAnalyticsConsent } from '../theme/SearchBar/useAnalyticsConsent';
import { trackSearchClick, trackNoResults } from '../theme/SearchBar/trackSearchEvent';
import { SearchAnalyticsProvider, useSearchAnalytics, useSearchResultsAnalytics } from '../theme/SearchBar/SearchAnalytics';
import {
  SDK_LANGUAGES,
  getInitialLanguageFilter,
  SDK_LANGUAGE_STORAGE_KEY,
} from '../theme/SearchBar/SDKLanguageFilter';
import {
  DOCS_BEFORE_FILTERED_REFERENCES,
  referenceSectionId,
  SdkReferenceResults,
  useReferenceSearch,
} from '../theme/SearchBar/SdkReferenceResults';
import { getLanguageLabel, getSectionLabel } from '../theme/SearchBar/sectionLabel';
import { decodeHits } from '../theme/SearchBar/decodeHit';
import { ALGOLIA_APP_ID, ALGOLIA_SEARCH_API_KEY, ALGOLIA_INDEX_NAME } from '../constants/algolia';
import '../theme/SearchBar/styles.css';

const searchClient = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_SEARCH_API_KEY);

// Stable references: an inline object literal would be a new object on every
// render, which resets the insights middleware's dedup cache and re-fires
// "Hits Viewed" for results it already reported.
const INSIGHTS_CONFIG_ENABLED = { insightsClient: aa };
const INSIGHTS_CONFIG_DISABLED = { insightsClient: undefined };

// Get the appropriate hierarchy attribute based on hit type
function getHierarchyAttribute(hit: any): string {
  if (hit.type && hit.type.startsWith('lvl')) {
    return `hierarchy.${hit.type}`;
  }
  const levels = ['lvl6', 'lvl5', 'lvl4', 'lvl3', 'lvl2', 'lvl1'];
  for (const level of levels) {
    if (hit.hierarchy?.[level]) {
      return `hierarchy.${level}`;
    }
  }
  return 'hierarchy.lvl1';
}

// Build breadcrumb path from hierarchy
function getBreadcrumbPath(hit: any): string[] {
  const path: string[] = [];
  const hierarchyAttr = getHierarchyAttribute(hit);
  const currentLevel = hierarchyAttr.replace('hierarchy.', '');
  const levelNum = parseInt(currentLevel.replace('lvl', ''), 10);

  // Add levels from lvl0 up to (but not including) the current level
  for (let i = 0; i < levelNum; i++) {
    const levelKey = `lvl${i}`;
    if (hit.hierarchy?.[levelKey]) {
      path.push(hit.hierarchy[levelKey]);
    }
  }

  return path;
}

function SearchResultItem({
  hit,
  sendEvent,
}: {
  hit: any;
  sendEvent: (eventType: string, hit: any, eventName: string) => void;
}) {
  const history = useHistory();
  const analytics = useSearchAnalytics();
  const hierarchyAttr = getHierarchyAttribute(hit);
  const breadcrumbs = getBreadcrumbPath(hit);
  const resultTitle = hit.hierarchy?.[hierarchyAttr.replace('hierarchy.', '')] || '';
  const sectionLabel = getSectionLabel(resultTitle, hit, getLanguageLabel(hit));

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    trackSearchClick(sendEvent, hit, analytics?.clickProperties(e.currentTarget));
    const fullUrl = hit.url || hit.objectID;
    try {
      const url = new URL(fullUrl, window.location.origin);
      if (url.origin !== window.location.origin) {
        // External URL (e.g. learn.temporal.io) — navigate directly
        window.location.href = fullUrl;
      } else {
        history.push(url.pathname + url.hash);
      }
    } catch {
      history.push(fullUrl);
    }
  };

  return (
    <a href={hit.url || hit.objectID} onClick={handleClick} className="search-page-result" data-search-hit-id={hit.objectID}>
      <div className="search-page-result-title">
        <Highlight attribute={hierarchyAttr} hit={hit} />
        {sectionLabel && <span className="search-page-result-section"> - {sectionLabel}</span>}
      </div>
      {breadcrumbs.length > 0 && (
        <div className="search-page-result-breadcrumb">
          {breadcrumbs.map((crumb, index) => (
            <React.Fragment key={index}>
              {index > 0 && <span className="search-page-breadcrumb-separator">›</span>}
              <span>{crumb}</span>
            </React.Fragment>
          ))}
        </div>
      )}
    </a>
  );
}

// Gates mounting the actual hits widget behind a typed query: useInfiniteHits
// registers an insights-aware widget, and with `insights: true` on the tree
// that auto-fires a "Hits Viewed" event for whatever it renders — including
// the default browse results Algolia returns for an empty query.
function SearchResultsSection({ selectedLanguages }: { selectedLanguages: string[] }) {
  const { query } = useSearchBox();
  const references = useReferenceSearch(query, selectedLanguages);
  const { nbHits } = useStats();
  const hasReferences = references.count > 0;
  useSearchResultsAnalytics(query, selectedLanguages, references.settled);

  useEffect(() => {
    if (query && references.settled && nbHits === 0 && !hasReferences) {
      trackNoResults(query);
    }
  }, [query, references.settled, nbHits, hasReferences]);

  if (!query) {
    return <div className="search-page-empty">Enter a search term to find documentation</div>;
  }

  const relatedGroups = references.groups.filter((group) => group.count > 0 && !group.promoted);
  const referenceSections = references.groups.map((group) => ({
    promoted: group.promoted,
    section: <SdkReferenceResults key={group.id} group={group} query={query} />,
  }));
  const showReferenceSidebar = relatedGroups.length > 0 && !references.prioritizeRelated;

  return (
    <>
      {showReferenceSidebar && relatedGroups.map(({ id, label }) => (
        <a className="sdk-reference-jump-link" key={id} href={`#${referenceSectionId(id)}`}>
          Jump to {label}
        </a>
      ))}
      <div
        className={showReferenceSidebar ? 'search-page-columns' : undefined}
        style={{ '--sdk-reference-panel-count': relatedGroups.length } as React.CSSProperties}
      >
        <SearchResultsList
          query={query}
          settled={references.settled}
          hasReferences={hasReferences}
          leadCount={references.prioritizeRelated ? DOCS_BEFORE_FILTERED_REFERENCES : undefined}
          promotedReferences={referenceSections.filter(({ promoted }) => promoted).map(({ section }) => section)}
          relatedReferences={referenceSections.filter(({ promoted }) => !promoted).map(({ section }) => section)}
        />
      </div>
    </>
  );
}

function SearchResultsList({
  query,
  settled,
  hasReferences,
  leadCount,
  promotedReferences,
  relatedReferences,
}: {
  query: string;
  settled: boolean;
  hasReferences: boolean;
  leadCount?: number;
  promotedReferences: React.ReactNode[];
  relatedReferences: React.ReactNode[];
}) {
  const { items, isLastPage, showMore, sendEvent } = useInfiniteHits({ transformItems: decodeHits });
  const { nbHits } = useStats();
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Infinite scroll using Intersection Observer
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !isLastPage) {
            showMore();
          }
        });
      },
      { rootMargin: '100px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isLastPage, showMore, items.length, leadCount]);

  const lead = leadCount === undefined ? items : items.slice(0, leadCount);
  const remaining = items.slice(lead.length);
  const renderHits = (hits: typeof items) => (
    <div className="search-page-results">
      {hits.map((hit) => <SearchResultItem key={hit.objectID} hit={hit} sendEvent={sendEvent} />)}
    </div>
  );
  const sentinel = (
    <div ref={sentinelRef} className="search-page-sentinel">
      {!isLastPage && <div className="search-page-loading">Loading more results...</div>}
    </div>
  );
  const docs = items.length ? (
    <div key="docs" className="search-page-docs">
      <div className="search-page-stats">{nbHits.toLocaleString()} documents found</div>
      {renderHits(lead)}
      {remaining.length === 0 && sentinel}
    </div>
  ) : settled && (
    <div key="docs" className="search-page-no-results">
      No {hasReferences ? 'documentation ' : ''}results found for "{query}"
    </div>
  );

  return [
    ...promotedReferences,
    docs,
    ...relatedReferences,
    remaining.length > 0 && (
      <div key="remaining-docs" className="search-page-docs">
        {renderHits(remaining)}
        {sentinel}
      </div>
    ),
  ];
}

function SearchInput() {
  const { query, refine } = useSearchBox();
  const location = useLocation();
  const history = useHistory();
  const [inputValue, setInputValue] = useState(query);

  // Sync URL query param with search
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlQuery = params.get('q') || '';
    if (urlQuery !== query) {
      refine(urlQuery);
      setInputValue(urlQuery);
    }
  }, [location.search]);

  // Update URL when query changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newQuery = e.target.value;
    setInputValue(newQuery);
    refine(newQuery);

    const params = new URLSearchParams(location.search);
    if (newQuery) {
      params.set('q', newQuery);
    } else {
      params.delete('q');
    }
    history.replace({ search: params.toString() });
  };

  return (
    <div className="search-page-input-wrapper">
      <input
        type="search"
        value={inputValue}
        onChange={handleInputChange}
        placeholder="Search documentation..."
        className="search-page-input"
        autoFocus
      />
    </div>
  );
}

function LanguageFilter({
  selectedLanguages,
  onLanguageChange,
}: {
  selectedLanguages: string[];
  onLanguageChange: (languages: string[]) => void;
}) {
  const analytics = useSearchAnalytics();

  const toggleLanguage = (langId: string) => {
    const selected = selectedLanguages.includes(langId);
    const newSelection = selected
      ? selectedLanguages.filter((id) => id !== langId)
      : [...selectedLanguages, langId];
    analytics?.filterChanged(newSelection, selected ? 'deselect' : 'select', langId);
    onLanguageChange(newSelection);
  };

  const clearAll = () => {
    analytics?.filterChanged([], 'clear');
    onLanguageChange([]);
  };

  const selectedLabels = selectedLanguages
    .map((id) => SDK_LANGUAGES.find((lang) => lang.id === id)?.label)
    .filter(Boolean)
    .join(', ');

  return (
    <div className="search-page-language-filter">
      <div className="search-page-language-filter-header">
        <span className="search-page-language-filter-title">Filter by SDK</span>
        {selectedLanguages.length > 0 && (
          <button className="search-page-language-filter-clear" onClick={clearAll} type="button">
            Clear all
          </button>
        )}
      </div>
      <div className="search-page-language-filter-options">
        {SDK_LANGUAGES.map((lang) => (
          <label key={lang.id} className="search-page-language-filter-option">
            <input
              type="checkbox"
              checked={selectedLanguages.includes(lang.id)}
              onChange={() => toggleLanguage(lang.id)}
            />
            <span>{lang.label}</span>
          </label>
        ))}
      </div>
      {selectedLanguages.length > 0 && (
        <div className="search-page-language-filter-note">Showing {selectedLabels} and language-agnostic content</div>
      )}
    </div>
  );
}

function SearchPageContent() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const initialQuery = params.get('q') || '';

  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(() => getInitialLanguageFilter());
  const searchRoot = useRef<HTMLDivElement>(null);
  // Without analytics consent, InstantSearch's insights middleware never
  // fires (no insightsClient), so no "Hits Viewed"/click events reach Algolia.
  const hasAnalyticsConsent = useAnalyticsConsent();

  const handleLanguageChange = (languages: string[]) => {
    setSelectedLanguages(languages);
    try {
      localStorage.setItem(SDK_LANGUAGE_STORAGE_KEY, JSON.stringify(languages));
    } catch (e) {
      console.error('Failed to save language filter:', e);
    }
  };

  // Build facet filters based on selected languages
  const facetFilters =
    selectedLanguages.length > 0
      ? SDK_LANGUAGES.filter((lang) => !selectedLanguages.includes(lang.id)).map((lang) => `sdk_language:-${lang.id}`)
      : undefined;

  return (
    <div className="search-page-container" ref={searchRoot}>
      <h1 className="search-page-title">Search results{initialQuery && <> for "{initialQuery}"</>}</h1>
      <InstantSearch
        searchClient={searchClient}
        indexName={ALGOLIA_INDEX_NAME}
        insights={hasAnalyticsConsent ? INSIGHTS_CONFIG_ENABLED : INSIGHTS_CONFIG_DISABLED}
        initialUiState={{
          [ALGOLIA_INDEX_NAME]: {
            query: initialQuery,
          },
        }}
      >
        <Configure
          hitsPerPage={50}
          facetFilters={facetFilters}
          attributesToRetrieve={[
            'hierarchy',
            'content',
            'anchor',
            'url',
            'url_without_anchor',
            'type',
            'sdk_language',
            'section_title',
          ]}
        />
        <SearchInput />
        <SearchAnalyticsProvider surface="page" enabled={hasAnalyticsConsent} root={searchRoot}>
          <LanguageFilter selectedLanguages={selectedLanguages} onLanguageChange={handleLanguageChange} />
          <SearchResultsSection selectedLanguages={selectedLanguages} />
        </SearchAnalyticsProvider>
      </InstantSearch>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Layout title="Search" description="Search Temporal documentation">
      <SearchPageContent />
    </Layout>
  );
}
