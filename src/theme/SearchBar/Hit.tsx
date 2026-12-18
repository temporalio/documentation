import React, { useEffect, useRef } from 'react';
import { Highlight, Snippet } from 'react-instantsearch';
import { useHistory } from '@docusaurus/router';
import { PageIcon, AnchorIcon, ExternalSiteIcon, TreeBranch } from './Icons';
import { trackSearchClick } from './trackSearchEvent';
import { getSectionLabel } from './sectionLabel';
import { useSearchAnalytics } from './SearchAnalytics';

interface HitProps {
  hit: any;
  isSelected: boolean;
  onNavigate: () => void;
  isAnchor?: boolean;
  isLastAnchor?: boolean;
  parentTitle?: string;
  languageLabel?: string;
  showSinglePath?: boolean;
  titleAttribute?: string;
  externalSite?: boolean;
  referenceLanguage?: string;
  referencePromoted?: boolean;
  sendEvent: (eventType: string, hit: any, eventName: string) => void;
}

// Get the appropriate hierarchy attribute based on hit type
function getHierarchyAttribute(hit: any): string {
  // The hit.type field indicates the hierarchy level (e.g., "lvl1", "lvl2", "lvl3")
  if (hit.type && hit.type.startsWith('lvl')) {
    return `hierarchy.${hit.type}`;
  }
  // Fallback: find the deepest populated hierarchy level
  const levels = ['lvl6', 'lvl5', 'lvl4', 'lvl3', 'lvl2', 'lvl1'];
  for (const level of levels) {
    if (hit.hierarchy?.[level]) {
      return `hierarchy.${level}`;
    }
  }
  return 'hierarchy.lvl1';
}

function getHierarchyPath(
  hit: any,
  hierarchyAttribute: string,
  parentTitle?: string,
  showSinglePath = false
): string[] {
  const currentLevel = hierarchyAttribute.replace('hierarchy.', '');
  const resultTitle = hit.hierarchy?.[currentLevel];
  const levels = ['lvl0', 'lvl1', 'lvl2', 'lvl3', 'lvl4', 'lvl5', 'lvl6'];
  const path = levels
    .slice(0, levels.indexOf(currentLevel))
    .map((level) => hit.hierarchy?.[level])
    .filter((value) => value && value !== resultTitle);

  if (path.length > 1 || showSinglePath) {
    return path;
  }

  return parentTitle && parentTitle !== resultTitle ? [parentTitle] : [];
}

export function Hit({
  hit,
  isSelected,
  onNavigate,
  isAnchor,
  isLastAnchor,
  parentTitle,
  languageLabel,
  showSinglePath,
  titleAttribute,
  externalSite,
  referenceLanguage,
  referencePromoted,
  sendEvent,
}: HitProps) {
  const history = useHistory();
  const analytics = useSearchAnalytics();
  const hitRef = useRef<HTMLAnchorElement>(null);

  const hierarchyAttribute = getHierarchyAttribute(hit);
  const hierarchyPath = titleAttribute ? [] : getHierarchyPath(hit, hierarchyAttribute, parentTitle, showSinglePath);
  const resultTitle = titleAttribute
    ? hit[titleAttribute]
    : hit.hierarchy?.[hierarchyAttribute.replace('hierarchy.', '')] || '';
  const sectionLabel = getSectionLabel(resultTitle, hit, languageLabel);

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
    onNavigate();
  };

  // Scroll into view when selected
  useEffect(() => {
    if (isSelected && hitRef.current) {
      hitRef.current.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [isSelected]);

  const hitClassName = [
    'custom-search-hit',
    isSelected ? 'custom-search-hit--selected' : '',
    isAnchor ? 'custom-search-hit--anchor' : 'custom-search-hit--page',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <a
      ref={hitRef}
      href={hit.url || hit.objectID}
      onClick={handleClick}
      className={hitClassName}
      data-search-hit-id={hit.objectID}
      data-sdk-reference-language={referenceLanguage}
      data-sdk-reference-promoted={referencePromoted}
      tabIndex={-1}
      role="option"
      aria-selected={isSelected}
      aria-description={externalSite ? 'External site' : undefined}
    >
      {isAnchor ? (
        <div className="custom-search-hit-icon-wrapper">
          <TreeBranch isLast={isLastAnchor ?? true} />
          <AnchorIcon />
        </div>
      ) : (
        <div className="custom-search-hit-icon-wrapper">
          <PageIcon />
        </div>
      )}
      <div className="custom-search-hit-content">
        <div className="custom-search-hit-title">
          <Highlight attribute={titleAttribute ?? hierarchyAttribute} hit={hit} />
          {externalSite && <ExternalSiteIcon />}
          {sectionLabel && <span className="custom-search-hit-language"> - {sectionLabel}</span>}
        </div>
        {hierarchyPath.length > 0 && <div className="custom-search-hit-path">{hierarchyPath.join(' > ')}</div>}
        {hit.content && (
          <div className="custom-search-hit-text">
            <Snippet attribute="content" hit={hit} />
          </div>
        )}
      </div>
    </a>
  );
}
