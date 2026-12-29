import React, { useEffect } from 'react';
import { useSearchBox, useStats } from 'react-instantsearch';
import { GroupedHits } from './GroupedHits';
import AskAIButton from './AskAIButton';
import { trackNoResults } from './trackSearchEvent';
import { useSearchAnalytics, useSearchResultsAnalytics } from './SearchAnalytics';
import { DOCS_BEFORE_FILTERED_REFERENCES, SdkReferenceResults, useReferenceSearch } from './SdkReferenceResults';

// The search input's aria-controls points here. Only one search modal is open at a time.
export const SEARCH_LISTBOX_ID = 'custom-search-listbox';

interface SearchResultsProps {
  onClose: () => void;
  selectedHitId: string | null;
  selectedLanguages: string[];
  onResultsChange: (count: number) => void;
}

export function SearchResults({ onClose, selectedHitId, selectedLanguages, onResultsChange }: SearchResultsProps) {
  // Read counts from useStats rather than useHits: useHits registers its own
  // insights-aware widget, and with `insights: true` on the tree that means
  // an extra automatic "Hits Viewed" event on top of GroupedHits' own. This
  // component only needs the count, not the hits themselves.
  const { query } = useSearchBox();
  const { nbHits } = useStats();
  const references = useReferenceSearch(query, selectedLanguages);
  const totalHits = nbHits + references.count;
  const analytics = useSearchAnalytics();
  useSearchResultsAnalytics(query, selectedLanguages, references.settled);

  // Notify parent when results change
  useEffect(() => {
    onResultsChange(query ? totalHits : 0);
  }, [query, totalHits, onResultsChange]);

  useEffect(() => {
    if (query && references.settled && totalHits === 0) {
      trackNoResults(query);
    }
  }, [query, references.settled, totalHits]);

  const handleSeeAllResults = () => {
    analytics?.continueInSearchPage(query);
    onClose();
    window.location.href = `/search?q=${encodeURIComponent(query)}`;
  };

  const referenceSections = references.groups.map((group) => ({
    promoted: group.promoted,
    section: (
      <SdkReferenceResults key={group.id} group={group} query={query} modal={{ selectedHitId, onClose }} />
    ),
  }));
  return (
    <div className="custom-search-results">
      {/* A listbox may hold only options and groups of options, so the buttons
          and the no-results message below sit outside it. */}
      <div role="listbox" id={SEARCH_LISTBOX_ID} aria-label="Search results">
        {query && (
          <GroupedHits
            selectedHitId={selectedHitId}
            onNavigate={onClose}
            leadCount={references.prioritizeRelated ? DOCS_BEFORE_FILTERED_REFERENCES : undefined}
            promotedReferences={referenceSections.filter(({ promoted }) => promoted).map(({ section }) => section)}
            relatedReferences={referenceSections.filter(({ promoted }) => !promoted).map(({ section }) => section)}
          />
        )}
      </div>
      {query && references.settled && totalHits === 0 && (
        <div className="custom-search-no-results">
          No results found for "{query}"
        </div>
      )}
      {query && nbHits > 0 && (
        <div id="ai-footer">
          <AskAIButton query={query} closeDocSearch={onClose} />
          <button
            className="custom-search-see-all"
            onClick={handleSeeAllResults}
            type="button"
          >
            See all {nbHits.toLocaleString()} {references.count > 0 ? 'docs results' : 'results'}
          </button>
        </div>
      )}
    </div>
  );
}
