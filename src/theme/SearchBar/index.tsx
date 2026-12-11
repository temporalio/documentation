import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { DocSearchButton } from '@docsearch/react/button';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import { useHistory } from '@docusaurus/router';
import { isRegexpStringMatch, useSearchLinkCreator } from '@docusaurus/theme-common';
import { useAlgoliaContextualFacetFilters, useSearchResultUrlProcessor } from '@docusaurus/theme-search-algolia/client';
import Translate from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import translations from '@theme/SearchTranslations';
import type {
  InternalDocSearchHit,
  DocSearchModal as DocSearchModalType,
  DocSearchModalProps,
  StoredDocSearchHit,
  DocSearchTransformClient,
  DocSearchHit,
} from '@docsearch/react';

import type { AutocompleteState } from '@algolia/autocomplete-core';
import type { FacetFilters } from 'algoliasearch/lite';
import AskAIButton from './AskAIButton';
import { getInitialLanguageFilter, SDK_LANGUAGE_STORAGE_KEY } from './SDKLanguageFilter';
// Loaded on demand, so InstantSearch and the Algolia client stay out of the
// bundle every page downloads. The search button starts the download when a
// reader points at it or focuses it, so the modal is usually ready by the
// click. Repeat calls reuse the same request.
const loadCustomSearchModal = () => import('./CustomSearchModal');
const CustomSearchModal = lazy(() =>
  loadCustomSearchModal().then((module) => ({ default: module.CustomSearchModal }))
);
const preloadCustomSearchModal = () => {
  void loadCustomSearchModal();
};
import { trackEvent } from '@site/src/utils/analytics';

type DocSearchProps = Omit<DocSearchModalProps, 'onClose' | 'initialScrollY'> & {
  contextualSearch?: string;
  externalUrlRegex?: string;
  searchPagePath: boolean | string;
};

let DocSearchModal: typeof DocSearchModalType | null = null;

function importDocSearchModalIfNeeded() {
  if (DocSearchModal) {
    return Promise.resolve();
  }
  return Promise.all([
    import('@docsearch/react/modal'),
    import('@docsearch/react/style'),
    import('./styles.css'),
  ]).then(([{ DocSearchModal: Modal }]) => {
    DocSearchModal = Modal;
  });
}

function useNavigator({ externalUrlRegex }: Pick<DocSearchProps, 'externalUrlRegex'>) {
  const history = useHistory();
  const [navigator] = useState<DocSearchModalProps['navigator']>(() => {
    return {
      navigate(params) {
        // Algolia results could contain URL's from other domains which cannot
        // be served through history and should navigate with window.location
        if (isRegexpStringMatch(externalUrlRegex, params.itemUrl)) {
          window.location.href = params.itemUrl;
        } else {
          history.push(params.itemUrl);
        }
      },
    };
  });
  return navigator;
}

function useTransformSearchClient(): DocSearchModalProps['transformSearchClient'] {
  const {
    siteMetadata: { docusaurusVersion },
  } = useDocusaurusContext();
  return useCallback(
    (searchClient: DocSearchTransformClient) => {
      searchClient.addAlgoliaAgent('docusaurus', docusaurusVersion);
      return searchClient;
    },
    [docusaurusVersion]
  );
}

function useTransformItems(props: Pick<DocSearchProps, 'transformItems'>) {
  const processSearchResultUrl = useSearchResultUrlProcessor();
  const [transformItems] = useState<DocSearchModalProps['transformItems']>(() => {
    return (items: DocSearchHit[]) =>
      props.transformItems
        ? // Custom transformItems
          props.transformItems(items)
        : // Default transformItems
          items.map((item) => ({
            ...item,
            url: processSearchResultUrl(item.url),
          }));
  });
  return transformItems;
}

function useResultsFooterComponent({
  closeModal,
}: {
  closeModal: () => void;
}): DocSearchProps['resultsFooterComponent'] {
  return useMemo(
    () =>
      ({ state }) => <ResultsFooter state={state} onClose={closeModal} />,
    [closeModal]
  );
}

function Hit({ hit, children }: { hit: InternalDocSearchHit | StoredDocSearchHit; children: React.ReactNode }) {
  return <Link to={hit.url}>{children}</Link>;
}

type ResultsFooterProps = {
  state: AutocompleteState<InternalDocSearchHit>;
  onClose: () => void;
};

function ResultsFooter({ state, onClose }: ResultsFooterProps) {
  const createSearchLink = useSearchLinkCreator();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <AskAIButton query={state.query} closeDocSearch={onClose} />
      <Link to={createSearchLink(state.query)} onClick={onClose}>
        <Translate id="theme.SearchBar.seeAll" values={{ count: state.context.nbHits }}>
          {'See all {count} results'}
        </Translate>
      </Link>
    </div>
  );
}

function useSearchParameters({ contextualSearch, ...props }: DocSearchProps): DocSearchProps['searchParameters'] {
  function mergeFacetFilters(f1: FacetFilters, f2: FacetFilters): FacetFilters {
    const normalize = (f: FacetFilters): FacetFilters => (typeof f === 'string' ? [f] : f);
    return [...normalize(f1), ...normalize(f2)];
  }

  const contextualSearchFacetFilters = useAlgoliaContextualFacetFilters() as FacetFilters;

  const configFacetFilters: FacetFilters = props.searchParameters?.facetFilters ?? [];

  const facetFilters: FacetFilters = contextualSearch
    ? // Merge contextual search filters with config filters
      mergeFacetFilters(contextualSearchFacetFilters, configFacetFilters)
    : // ... or use config facetFilters
      configFacetFilters;

  // We let users override default searchParameters if they want to
  return {
    ...props.searchParameters,
    facetFilters,
  };
}

function DocSearch({ externalUrlRegex, appId, apiKey, indexName, ...props }: DocSearchProps) {
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(() => getInitialLanguageFilter());
  const searchButtonRef = useRef<HTMLButtonElement>(null as any);
  const [isOpen, setIsOpen] = useState(false);

  // Autocapture only sees clicks on the search button, not the keyboard
  // shortcuts, so record every way the modal opens with one explicit event.
  const openModal = useCallback((method: 'button' | 'shortcut', shortcut?: string) => {
    trackEvent('Docs Search Opened', { method, ...(shortcut && { shortcut }) });
    setIsOpen(true);
  }, []);

  const openModalFromButton = useCallback(() => openModal('button'), [openModal]);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    searchButtonRef.current?.focus();
  }, []);

  const handleLanguageChange = useCallback((languages: string[]) => {
    setSelectedLanguages(languages);
    try {
      localStorage.setItem(SDK_LANGUAGE_STORAGE_KEY, JSON.stringify(languages));
    } catch (e) {
      console.error('Failed to save language filter:', e);
    }
  }, []);

  // Handle keyboard shortcuts to open the modal (Cmd+K, Ctrl+K, /)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't open if modal is already open
      if (isOpen) return;

      // Cmd+K or Ctrl+K
      if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        openModal('shortcut', 'mod+k');
        return;
      }

      // "/" key - but not when typing in an input/textarea
      if (event.key === '/' &&
          !(event.target instanceof HTMLInputElement) &&
          !(event.target instanceof HTMLTextAreaElement) &&
          !(event.target as HTMLElement)?.isContentEditable) {
        event.preventDefault();
        openModal('shortcut', '/');
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, openModal]);

  return (
    <>
      <Head>
        {/* This hints the browser that the website will load data from Algolia,
        and allows it to preconnect to the DocSearch cluster. It makes the first
        query faster, especially on mobile. */}
        <link rel="preconnect" href={`https://${appId}-dsn.algolia.net`} crossOrigin="anonymous" />
      </Head>

      <DocSearchButton
        onClick={openModalFromButton}
        onPointerEnter={preloadCustomSearchModal}
        onFocus={preloadCustomSearchModal}
        ref={searchButtonRef}
        translations={props.translations?.button ?? translations.button}
      />

      {isOpen &&
        createPortal(
          <Suspense fallback={null}>
            <CustomSearchModal
              appId={appId}
              apiKey={apiKey}
              indexName={indexName}
              onClose={closeModal}
              selectedLanguages={selectedLanguages}
              onLanguageChange={handleLanguageChange}
            />
          </Suspense>,
          document.body
        )}
    </>
  );
}

export default function SearchBar(): ReactNode {
  const { siteConfig } = useDocusaurusContext();
  return <DocSearch {...(siteConfig.themeConfig.algolia as DocSearchProps)} />;
}
