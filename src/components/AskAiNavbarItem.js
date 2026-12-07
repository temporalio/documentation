import React from 'react';
import { trackEvent } from '@site/src/utils/analytics';
import { loadKapa, openKapa } from '@site/src/utils/kapa';

export default function AskAiNavbarItem() {
  const handleAskAI = () => {
    // The widget loads on first use. widget_loaded is false when the Kapa script
    // didn't load (for example, blocked by an ad blocker), so the click didn't
    // open anything.
    openKapa().then((loaded) => trackEvent('Docs Ask AI Opened', { surface: 'navbar', widget_loaded: loaded }));
  };

  return (
    <button
      className="ask-ai-navbar-button"
      onClick={handleAskAI}
      // Start downloading the widget when the reader shows intent, so it's
      // usually ready by the click.
      onPointerEnter={() => loadKapa()}
      onFocus={() => loadKapa()}
      aria-label="Ask AI"
      title="Ask AI"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2L13.09 8.26L20 9L13.09 9.74L12 16L10.91 9.74L4 9L10.91 8.26L12 2Z" fill="currentColor" />
        <path d="M19 15L19.5 17L21.5 17.5L19.5 18L19 20L18.5 18L16.5 17.5L18.5 17L19 15Z" fill="currentColor" />
        <path d="M5 6L5.5 7.5L7 8L5.5 8.5L5 10L4.5 8.5L3 8L4.5 7.5L5 6Z" fill="currentColor" />
      </svg>
      <span className="ask-ai-text">Ask AI</span>
    </button>
  );
}
