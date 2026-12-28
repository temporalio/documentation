import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { InstantSearch, SearchBox, Configure } from 'react-instantsearch';
import { liteClient as algoliasearch } from 'algoliasearch/lite';
import aa from './algoliaInsights';
import { useAnalyticsConsent } from './useAnalyticsConsent';
import { ClearButton } from './ClearButton';
import { LanguageFilter } from './LanguageFilter';
import { SEARCH_LISTBOX_ID, SearchResults } from './SearchResults';
import { searchOptionId } from './Hit';
import { SearchFooter } from './SearchFooter';
import { SDK_LANGUAGES } from './SDKLanguageFilter';
import { SearchAnalyticsProvider } from './SearchAnalytics';

// Stable references: an inline object literal would be a new object on every
// render, which resets the insights middleware's dedup cache and re-fires
// "Hits Viewed" for results it already reported.
const INSIGHTS_CONFIG_ENABLED = { insightsClient: aa };
const INSIGHTS_CONFIG_DISABLED = { insightsClient: undefined };

function optionElements(root: HTMLElement | null): HTMLAnchorElement[] {
  return Array.from(root?.querySelectorAll<HTMLAnchorElement>(`#${SEARCH_LISTBOX_ID} [role="option"]`) ?? []);
}

function optionKey(option: HTMLElement): string | null {
  return option.dataset.searchHitId ?? option.dataset.searchOption ?? null;
}

interface CustomSearchModalProps {
  appId: string;
  apiKey: string;
  indexName: string;
  onClose: () => void;
  selectedLanguages: string[];
  onLanguageChange: (languages: string[]) => void;
}

export function CustomSearchModal({
  appId,
  apiKey,
  indexName,
  onClose,
  selectedLanguages,
  onLanguageChange,
}: CustomSearchModalProps) {
  // Memoized: an unmemoized client is a new instance every render, which
  // made InstantSearch re-search and re-fire insights events on nearly
  // every state change in this component (e.g. every keystroke).
  const searchClient = useMemo(() => algoliasearch(appId, apiKey), [appId, apiKey]);
  // Without analytics consent, InstantSearch's insights middleware never
  // fires (no insightsClient), so no "Hits Viewed"/click events reach Algolia.
  const hasAnalyticsConsent = useAnalyticsConsent();
  const insightsConfig = hasAnalyticsConsent ? INSIGHTS_CONFIG_ENABLED : INSIGHTS_CONFIG_DISABLED;
  const [selectedHitId, setSelectedHitId] = useState<string | null>(null);
  const [resultCount, setResultCount] = useState(0);
  const [isFilterCollapsed, setIsFilterCollapsed] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const hasScrolledRef = useRef(false);

  // Prevent background scroll when modal is open
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Reset the selection when SDK filters change
  useEffect(() => {
    setSelectedHitId(null);
  }, [selectedLanguages]);

  // Handle results change - only reset selection when count actually changes
  const handleResultsChange = useCallback((count: number) => {
    setResultCount((prevCount) => {
      // Only reset selection if the result count changed
      if (prevCount !== count) {
        setSelectedHitId(null);
      }
      return count;
    });
  }, []);

  // Auto-collapse filter on scroll (only if no filters selected)
  useEffect(() => {
    const modalElement = modalRef.current;
    if (!modalElement) return;

    // Find the results container within the modal
    const resultsContainer = modalElement.querySelector('.custom-search-results');
    if (!resultsContainer) return;

    const handleScroll = () => {
      if (!hasScrolledRef.current && selectedLanguages.length === 0 && !isFilterCollapsed) {
        hasScrolledRef.current = true;
        setIsFilterCollapsed(true);
      }
    };

    resultsContainer.addEventListener('scroll', handleScroll);
    return () => resultsContainer.removeEventListener('scroll', handleScroll);
  }, [selectedLanguages.length, isFilterCollapsed, resultCount]);

  // Reset scroll tracking when filter is manually expanded
  const handleToggleCollapse = useCallback(() => {
    setIsFilterCollapsed((prev) => {
      if (prev) {
        // Expanding - reset scroll tracking
        hasScrolledRef.current = false;
      }
      return !prev;
    });
  }, []);

  // Focus stays in the input; aria-activedescendant on the input tells screen
  // readers which option the arrow keys picked, so scroll that option into view.
  useEffect(() => {
    if (selectedHitId) {
      document.getElementById(searchOptionId(selectedHitId))?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedHitId]);

  // Keyboard navigation and focus trap
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle if the modal is mounted
      if (!modalRef.current) return;

      const hits = optionElements(modalRef.current);
      const selectedIndex = hits.findIndex((hit) => optionKey(hit) === selectedHitId);

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        const nextIndex =
          e.key === 'ArrowDown' ? Math.min(selectedIndex + 1, hits.length - 1) : selectedIndex - 1;
        setSelectedHitId(hits[nextIndex] ? optionKey(hits[nextIndex]) : null);
        return;
      }

      if (e.key === 'Enter') {
        // Only handle Enter for navigation if a result is selected
        if (selectedIndex >= 0) {
          e.preventDefault();
          e.stopPropagation();
          hits[selectedIndex].click();
        }
        return;
      }

      if (e.key === 'Tab') {
        setSelectedHitId(null);
        // Focus trap logic
        const focusableElements = modalRef.current.querySelectorAll(
          'input, button, a[href]:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements[0] as HTMLElement;
        const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

        if (e.shiftKey) {
          // Shift+Tab - if on first element, go to last
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement?.focus();
          }
        } else {
          // Tab - if on last element, go to first
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement?.focus();
          }
        }
      }
    };

    // Add event listener in capture phase to intercept before child elements
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose, selectedHitId]);

  // Build facet filters based on selected languages
  // Uses negative filters to exclude unselected languages
  // This shows selected languages + language-agnostic content (no sdk_language attribute)
  const facetFilters =
    selectedLanguages.length > 0
      ? SDK_LANGUAGES.filter((lang) => !selectedLanguages.includes(lang.id)).map((lang) => `sdk_language:-${lang.id}`)
      : undefined;

  return (
    <div className="custom-search-overlay" onClick={onClose} role="presentation">
      <div
        ref={modalRef}
        className="custom-search-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Search documentation"
      >
        <InstantSearch searchClient={searchClient} indexName={indexName} insights={insightsConfig}>
          <Configure
            hitsPerPage={20}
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
          <div className="custom-search-header">
            <SearchBox
              placeholder="Search documentation..."
              autoFocus
              inputProps={{
                role: 'combobox',
                'aria-autocomplete': 'list',
                'aria-controls': SEARCH_LISTBOX_ID,
                'aria-expanded': resultCount > 0,
                'aria-activedescendant': selectedHitId ? searchOptionId(selectedHitId) : undefined,
              }}
              classNames={{
                root: 'custom-search-box',
                form: 'custom-search-form',
                input: 'custom-search-input',
                submit: 'custom-search-submit',
                reset: 'custom-search-reset',
              }}
            />
            <ClearButton />
            <button className="custom-search-close" onClick={onClose} aria-label="Close search">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10 8.586L2.929 1.515 1.515 2.929 8.586 10l-7.071 7.071 1.414 1.414L10 11.414l7.071 7.071 1.414-1.414L11.414 10l7.071-7.071-1.414-1.414L10 8.586z" />
              </svg>
            </button>
          </div>
          <SearchAnalyticsProvider surface="modal" enabled={hasAnalyticsConsent} root={modalRef}>
            <LanguageFilter
              selectedLanguages={selectedLanguages}
              onLanguageChange={onLanguageChange}
              isCollapsed={isFilterCollapsed}
              onToggleCollapse={handleToggleCollapse}
            />
            <SearchResults
              onClose={onClose}
              selectedHitId={selectedHitId}
              selectedLanguages={selectedLanguages}
              onResultsChange={handleResultsChange}
            />
          </SearchAnalyticsProvider>
          <SearchFooter />
          {/* Screen reader announcements */}
          <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {resultCount > 0 ? `${resultCount} results found` : ''}
          </div>
        </InstantSearch>
      </div>
    </div>
  );
}
