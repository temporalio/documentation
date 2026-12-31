import React, { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import clsx from 'clsx';
import { useTabs } from '@docusaurus/theme-common/internal';
import type { Props } from '@theme/TabItem';
import styles from './styles.module.css';

// useLayoutEffect warns during server rendering; the attribute only matters in the browser.
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Swizzled from @docusaurus/theme-classic so inactive panels use
 * hidden="until-found" instead of plain `hidden`. The browser's Find in page
 * can then match text in an inactive tab; on a match it fires `beforematch`,
 * and this panel selects its own tab so the tab list stays in step.
 *
 * React 19 renders `hidden` only as a boolean, so React keeps rendering
 * `hidden` (which also hides inactive panels in the server-rendered HTML) and
 * the layout effect upgrades it to "until-found" before the browser paints.
 */
export default function TabItem({ children, className, value }: Props): ReactNode {
  const { selectedValue, selectValue, lazy } = useTabs();
  const isSelected = value === selectedValue;
  const panelRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    if (!isSelected) {
      panelRef.current?.setAttribute('hidden', 'until-found');
    }
  }, [isSelected]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || isSelected) {
      return;
    }
    const handleBeforeMatch = () => selectValue(value);
    panel.addEventListener('beforematch', handleBeforeMatch);
    return () => panel.removeEventListener('beforematch', handleBeforeMatch);
  }, [isSelected, selectValue, value]);

  // TODO Docusaurus v4: use <Activity> ?
  if (!isSelected && lazy) {
    return null;
  }
  return (
    <div ref={panelRef} role="tabpanel" className={clsx(styles.tabItem, className)} hidden={!isSelected}>
      {children}
    </div>
  );
}
