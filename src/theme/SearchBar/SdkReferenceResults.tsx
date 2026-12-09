import React, { useEffect, useState, type ReactNode } from 'react';
import {
  Configure,
  Highlight,
  Index,
  useInfiniteHits,
  useInstantSearch,
  type UseInfiniteHitsProps,
} from 'react-instantsearch';
import { ALGOLIA_SDK_REFERENCE_INDEX_NAME } from '../../constants/algolia';
import { Hit } from './Hit';
import { trackSearchClick } from './trackSearchEvent';

const SDK_REFERENCE_LANGUAGES = ['python', 'typescript'];
const referenceAttributes = ['symbol', 'content', 'sdk_language', 'section_title', 'url'];

export const SDK_REFERENCE_SECTION_ID = 'sdk-api-reference';

type ReferenceHit = {
  symbol: string;
  section_title: string;
  url: string;
};

function getReferenceLanguages(selectedLanguages: string[]): string[] {
  return selectedLanguages.length
    ? SDK_REFERENCE_LANGUAGES.filter((language) => selectedLanguages.includes(language))
    : SDK_REFERENCE_LANGUAGES;
}

export function useReferenceSearch(query: string, selectedLanguages: string[]) {
  const languages = getReferenceLanguages(selectedLanguages);
  const [referenceUnavailable, setReferenceUnavailable] = useState(false);
  const enabled = !referenceUnavailable && Boolean(query.trim() && languages.length);
  const { results, scopedResults, status } = useInstantSearch({ catchError: true });

  // A failed subquery rejects the entire Algolia batch. Removing the reference
  // index lets InstantSearch rerun the search against the docs index alone.
  useEffect(() => {
    if (enabled && status === 'error') setReferenceUnavailable(true);
  }, [enabled, status]);
  const references = enabled
    ? scopedResults.find(({ indexId }) => indexId === ALGOLIA_SDK_REFERENCE_INDEX_NAME)?.results
    : undefined;

  return {
    enabled,
    languages,
    count: references?.query === query ? references.nbHits : 0,
    settled: status === 'idle' && results.query === query && (!enabled || references?.query === query),
  };
}

export function SdkReferenceIndex({
  languages,
  hitsPerPage,
  children,
}: {
  languages: string[];
  hitsPerPage: number;
  children: ReactNode;
}) {
  return (
    <Index indexName={ALGOLIA_SDK_REFERENCE_INDEX_NAME}>
      <Configure
        hitsPerPage={hitsPerPage}
        facetFilters={[languages.map((language) => `sdk_language:${language}`)]}
        attributesToRetrieve={referenceAttributes}
        attributesToHighlight={['symbol']}
        attributesToSnippet={['content:24']}
      />
      {children}
    </Index>
  );
}

type ModalNavigation = {
  selectedHitId: string | null;
  onClose: () => void;
  query: string;
};

const infiniteHitsOptions: UseInfiniteHitsProps<ReferenceHit> = { showPrevious: false };

export function SdkReferenceResults({ modal }: { modal?: ModalNavigation }) {
  const { items, isLastPage, showMore, sendEvent } = useInfiniteHits<ReferenceHit>(infiniteHitsOptions);
  if (!items.length) return null;

  if (modal) {
    return (
      <div className="custom-search-section sdk-reference-modal">
        <div className="custom-search-section-header">SDK API Reference</div>
        <div className="custom-search-section-hits">
          {items.map((hit) => (
            <Hit
              key={hit.objectID}
              hit={hit}
              titleAttribute="symbol"
              isSelected={hit.objectID === modal.selectedHitId}
              onNavigate={modal.onClose}
              sendEvent={sendEvent}
            />
          ))}
        </div>
        {!isLastPage && (
          <a
            className="sdk-reference-more"
            href={`/search?q=${encodeURIComponent(modal.query)}#${SDK_REFERENCE_SECTION_ID}`}
            onClick={modal.onClose}
          >
            See more SDK API results
          </a>
        )}
      </div>
    );
  }

  return (
    <section className="sdk-reference-panel" id={SDK_REFERENCE_SECTION_ID} aria-labelledby="sdk-reference-title">
      <h2 id="sdk-reference-title">SDK API Reference</h2>
      {items.map((hit) => (
        <a
          key={hit.objectID}
          className="sdk-reference-result"
          href={hit.url}
          onClick={() => trackSearchClick(sendEvent, hit)}
        >
          <Highlight attribute="symbol" hit={hit} />
          <span className="sdk-reference-source">{hit.section_title}</span>
        </a>
      ))}
      {!isLastPage && (
        <button className="sdk-reference-more" type="button" onClick={showMore}>
          Show more SDK API results
        </button>
      )}
    </section>
  );
}
