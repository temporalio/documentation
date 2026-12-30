import React, { useEffect, useId, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import styles from './ToolTipTerm.module.css';

/**
 * A term that opens a short definition card when clicked (a "toggletip").
 *
 * The term is a real <button> that opens a native popover with
 * popovertarget. The popover light-dismisses (click outside or Escape), and
 * because it comes right after the button in the DOM, Tab moves from the term
 * into the card's links and Done button. Each instance gets its own id, so
 * several terms on one page don't share one.
 */
const ToolTipTerm = ({ term, tooltip, src }) => {
  const [tooltipContent, setTooltipContent] = useState(tooltip);
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef(null);
  const popoverId = useId();
  const headingId = useId();

  useEffect(() => {
    if (tooltip) {
      return;
    }
    const filename = src ? `${src}.md` : `${term}.md`;
    fetch(`/terms/${filename}`)
      .then((response) => response.text())
      .then(setTooltipContent)
      .catch((error) => {
        console.error('Error loading tooltip content:', error);
        setTooltipContent('Tooltip content not found.');
      });
  }, [term, tooltip, src]);

  // Keep the button's aria-expanded in step however the popover opens or closes.
  useEffect(() => {
    const popover = popoverRef.current;
    if (!popover) {
      return;
    }
    const handleToggle = (event) => setIsOpen(event.newState === 'open');
    popover.addEventListener('toggle', handleToggle);
    return () => popover.removeEventListener('toggle', handleToggle);
  }, []);

  return (
    <>
      <button
        type="button"
        className={styles.term}
        popoverTarget={popoverId}
        popoverTargetAction="show"
        aria-expanded={isOpen}
      >
        {term}
      </button>
      <span
        ref={popoverRef}
        id={popoverId}
        className={styles.card}
        popover="auto"
        role="tooltip"
        aria-labelledby={headingId}
      >
        <span className={styles.heading} id={headingId}>
          {term}
        </span>
        <span className={styles.body}>
          {/* The card sits inside the sentence's <p>, which can't contain another <p>. */}
          <ReactMarkdown
            children={tooltipContent}
            components={{ p: ({ node, ...props }) => <span className={styles.paragraph} {...props} /> }}
          />
        </span>
        <button type="button" className={styles.done} popoverTarget={popoverId} popoverTargetAction="hide">
          Done
        </button>
      </span>
    </>
  );
};

export default ToolTipTerm;
