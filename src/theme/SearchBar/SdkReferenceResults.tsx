import React, { useEffect, useRef, useState } from 'react';
import {
  Configure,
  Highlight,
  Index,
  useInfiniteHits,
  useInstantSearch,
  type UseInfiniteHitsProps,
} from 'react-instantsearch';
import { ALGOLIA_SDK_REFERENCE_INDEX_NAME } from '../../constants/algolia';
import { Hit, searchOptionId } from './Hit';
import { ExternalSiteIcon } from './Icons';
import { SDKS } from '../../constants/sdks';
import { trackSearchClick } from './trackSearchEvent';
import { useSearchAnalytics } from './SearchAnalytics';
import { isExactSymbol } from './searchSymbol';

const indexedSdkIds = ['go', 'dotnet', 'php', 'python', 'ruby', 'rust', 'typescript'];
const SDK_REFERENCE_LANGUAGES = SDKS.filter(({ id }) => indexedSdkIds.includes(id)).map(
  ({ id, label, apiReferenceHref }) => ({
    id,
    label,
    hostname: id === 'go' ? 'pkg.go.dev' : new URL(apiReferenceHref).hostname,
  })
);
const referenceAttributes = ['symbol', 'content', 'url'];

export const DOCS_BEFORE_FILTERED_REFERENCES = 2;

type ReferenceHit = {
  symbol: string;
  url: string;
};

type ReferenceGroup = {
  id: string;
  label: string;
  hostname: string;
  promoted: boolean;
  count: number;
};

function referenceIndexId(language: string) {
  return `${ALGOLIA_SDK_REFERENCE_INDEX_NAME}-${language}`;
}

export function referenceSectionId(language: string) {
  return `${language}-reference`;
}

export function useReferenceSearch(query: string, selectedLanguages: string[]) {
  const [referenceUnavailable, setReferenceUnavailable] = useState(false);
  const { results, scopedResults, status } = useInstantSearch({ catchError: true });
  const firstPageMatches = useRef(new Map<string, { query: string; promoted: boolean }>());

  const languages = referenceUnavailable || !query.trim()
    ? []
    : SDK_REFERENCE_LANGUAGES.filter(({ id }) => !selectedLanguages.length || selectedLanguages.includes(id));

  // A failed subquery rejects the entire Algolia batch. Removing the reference
  // indices lets InstantSearch rerun the search against the docs index alone.
  const enabled = languages.length > 0;
  useEffect(() => {
    if (enabled && status === 'error') setReferenceUnavailable(true);
  }, [enabled, status]);

  const languageResults = languages.map((language) => ({
    language,
    result: scopedResults.find(({ indexId }) => indexId === referenceIndexId(language.id))?.results,
  }));

  useEffect(() => {
    // A language stays promoted while the reader loads subsequent pages.
    for (const { id } of SDK_REFERENCE_LANGUAGES) {
      const result = scopedResults.find(({ indexId }) => indexId === referenceIndexId(id))?.results;
      if (result?.query === query && result.page === 0) {
        firstPageMatches.current.set(id, {
          query,
          promoted: result.hits.some((hit) => isExactSymbol(query, hit.symbol)),
        });
      }
    }
  }, [scopedResults, query]);

  const groups = languageResults.map(({ language, result }): ReferenceGroup => {
    const count = result?.query === query ? result.nbHits : 0;
    const firstPage = firstPageMatches.current.get(language.id);
    const promoted = result?.page === 0
      ? result.hits.some((hit) => isExactSymbol(query, hit.symbol))
      : firstPage?.query === query && firstPage.promoted;
    return { ...language, count, promoted: count > 0 && Boolean(promoted) };
  });

  return {
    groups,
    prioritizeRelated: selectedLanguages.length > 0 && groups.some((group) => group.count > 0 && !group.promoted),
    count: groups.reduce((count, group) => count + group.count, 0),
    settled:
      status === 'idle' && results.query === query && languageResults.every(({ result }) => result?.query === query),
  };
}

type ModalNavigation = {
  selectedHitId: string | null;
  onClose: () => void;
};

const infiniteHitsOptions: UseInfiniteHitsProps<ReferenceHit> = { showPrevious: false };

type ReferenceResultsProps = {
  group: ReferenceGroup;
  query: string;
  modal?: ModalNavigation;
};

export function SdkReferenceResults({ group, query, modal }: ReferenceResultsProps) {
  return (
    <Index indexName={ALGOLIA_SDK_REFERENCE_INDEX_NAME} indexId={referenceIndexId(group.id)}>
      <Configure
        hitsPerPage={8}
        minWordSizefor1Typo={6}
        facetFilters={[`sdk_language:${group.id}`]}
        attributesToRetrieve={referenceAttributes}
        attributesToHighlight={['symbol']}
        attributesToSnippet={['content:24']}
      />
      <ReferenceHits group={group} query={query} modal={modal} />
    </Index>
  );
}

function ReferenceHeading({
  group,
  titleId,
  modal = false,
}: {
  group: ReferenceGroup;
  titleId: string;
  modal?: boolean;
}) {
  return (
    <div
      className={modal ? 'custom-search-section-header sdk-reference-heading' : 'sdk-reference-heading'}
      role={modal ? 'presentation' : undefined}
    >
      {/* In the modal this labels a group inside a listbox, which can't hold a heading. */}
      <h2 id={titleId} role={modal ? 'presentation' : undefined}>
        {group.label} SDK reference
      </h2>
      <span className="sdk-reference-host">{group.hostname}</span>
    </div>
  );
}

function ReferenceHits({ group, query, modal }: ReferenceResultsProps) {
  const { items, isLastPage, showMore, sendEvent } = useInfiniteHits<ReferenceHit>(infiniteHitsOptions);
  const analytics = useSearchAnalytics();
  const [expandedQuery, setExpandedQuery] = useState<string>();
  const id = referenceSectionId(group.id);
  const titleId = `${modal ? 'modal-' : ''}${id}-title`;
  const hasResults = group.count > 0 && items.length > 0;

  useEffect(() => {
    if (!modal && hasResults && window.location.hash === `#${id}`) {
      document.getElementById(id)?.scrollIntoView();
    }
  }, [hasResults, id, modal]);

  if (!hasResults) return null;

  const matchingHits = group.promoted ? items.filter((hit) => isExactSymbol(query, hit.symbol)) : items;
  const showRelated = group.promoted && !modal && expandedQuery === query;
  const visibleHits = showRelated
    ? [...matchingHits, ...items.filter((hit) => !isExactSymbol(query, hit.symbol))]
    : modal
      ? matchingHits.slice(0, 3)
      : matchingHits;
  const hasMore = visibleHits.length < items.length || !isLastPage;

  if (modal) {
    const moreOptionKey = `more-${group.id}`;
    return (
      <div className="custom-search-section sdk-reference-modal" role="group" aria-labelledby={titleId}>
        <ReferenceHeading group={group} titleId={titleId} modal />
        <div className="custom-search-section-hits" role="none">
          {visibleHits.map((hit) => (
            <Hit
              key={hit.objectID}
              hit={hit}
              titleAttribute="symbol"
              externalSite
              referenceLanguage={group.id}
              referencePromoted={group.promoted}
              isSelected={hit.objectID === modal.selectedHitId}
              onNavigate={modal.onClose}
              sendEvent={sendEvent}
            />
          ))}
        </div>
        {hasMore && (
          // An option, not a plain link, so the arrow keys reach it. It uses
          // data-search-option rather than data-search-hit-id so analytics
          // doesn't count it as a result.
          <a
            className="sdk-reference-more"
            id={searchOptionId(moreOptionKey)}
            role="option"
            aria-selected={modal.selectedHitId === moreOptionKey}
            tabIndex={-1}
            data-search-option={moreOptionKey}
            href={`/search?q=${encodeURIComponent(query)}#${id}`}
            onClick={(event) => {
              analytics?.moreResults(group.id, 'open_search_page');
              if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                analytics?.continueInSearchPage(query);
              }
              modal.onClose();
            }}
          >
            See more {group.label} results
          </a>
        )}
      </div>
    );
  }

  const handleShowMore = () => {
    analytics?.moreResults(group.id, 'expand');
    if (group.promoted) setExpandedQuery(query);
    if (visibleHits.length === items.length) showMore();
  };

  return (
    <section
      className={`sdk-reference-panel${group.promoted ? ' sdk-reference-promoted' : ''}`}
      id={id}
      aria-labelledby={titleId}
    >
      <ReferenceHeading group={group} titleId={titleId} />
      {visibleHits.map((hit) => (
        <a
          key={hit.objectID}
          className="sdk-reference-result"
          href={hit.url}
          aria-description="External site"
          data-search-hit-id={hit.objectID}
          data-sdk-reference-language={group.id}
          data-sdk-reference-promoted={group.promoted && isExactSymbol(query, hit.symbol)}
          onClick={(event) => trackSearchClick(sendEvent, hit, analytics?.clickProperties(event.currentTarget))}
        >
          <Highlight attribute="symbol" hit={hit} />
          <ExternalSiteIcon />
        </a>
      ))}
      {hasMore && (
        <button className="sdk-reference-more" type="button" onClick={handleShowMore}>
          Show more {group.label} results
        </button>
      )}
    </section>
  );
}
