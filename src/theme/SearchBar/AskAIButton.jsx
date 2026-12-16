import { trackEvent } from '@site/src/utils/analytics';
import { loadKapa, openKapa } from '@site/src/utils/kapa';

function AskAIButton({ query, closeDocSearch }) {
  // Open Kapa with the query, loading the widget first if this is its first use.
  const handleClick = () => {
    trackEvent('Docs Ask AI Opened', { surface: 'search', query });
    closeDocSearch();
    openKapa({ query, submit: true });
  };

  // Only show the button when there's an active query
  return query ? (
    <button
      className="ask-ai-button"
      onClick={handleClick}
      onPointerEnter={() => loadKapa()}
      onFocus={() => loadKapa()}
    >
      <span className="search-ask-ai-text">Ask AI about "{query}"</span>
    </button>
  ) : null;
}

export default AskAIButton;
