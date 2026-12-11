import React from 'react';
import Head from '@docusaurus/Head';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {
  organizationReference,
  organizationSchema,
  softwareApplicationSchema,
} from '@site/src/constants/organizationSchema';

// The docs landing page is the one canonical page on this property that
// carries the full Organization + SoftwareApplication block (see the
// JSON-LD audit's "Implementation Guidance" on full block placement).
// Duplicating that full block on every page is what caused the drift the
// audit flagged, so every other page gets a lightweight WebPage node with a
// bare `publisher` reference instead.
const CANONICAL_LANDING_PERMALINK = '/';

export default function DocItemStructuredData(): JSX.Element {
  const { metadata, frontMatter } = useDoc();
  const { siteConfig } = useDocusaurusContext();

  if (metadata.permalink === CANONICAL_LANDING_PERMALINK) {
    return (
      <Head>
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [organizationSchema, softwareApplicationSchema],
          })}
        </script>
      </Head>
    );
  }

  const pageUrl = `${siteConfig.url}${metadata.permalink}`;
  // The page's last significant change, the same date as its sitemap
  // <lastmod>. See plugins/shared/lastModified.js.
  const dateModified = metadata.lastUpdatedAt ? new Date(metadata.lastUpdatedAt).toISOString().split('T')[0] : undefined;

  const definedTerms = (frontMatter as { definedTerms?: GlossaryTerm[] }).definedTerms;

  return (
    <Head>
      <script type="application/ld+json">
        {JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': `${pageUrl}#webpage`,
          url: pageUrl,
          name: metadata.title,
          ...(dateModified && { dateModified }),
          publisher: organizationReference,
        })}
      </script>
      {definedTerms && definedTerms.length > 0 && (
        <script type="application/ld+json">
          {JSON.stringify(definedTermSet(pageUrl, metadata, definedTerms, siteConfig.url))}
        </script>
      )}
    </Head>
  );
}

// Terms collected from the page by plugins/glossary-schema/remarkPlugin.js.
type GlossaryTerm = { id: string; name: string; description: string; link?: string };

function absoluteUrl(link: string, siteUrl: string): string {
  if (/^https?:\/\//.test(link)) return link;
  // Vercel redirects a trailing-slash path to the same path without it.
  const [pathPart, hash] = link.split('#');
  const trimmed = pathPart.length > 1 ? pathPart.replace(/\/+$/, '') : pathPart;
  return `${siteUrl}${trimmed}${hash ? `#${hash}` : ''}`;
}

function definedTermSet(
  pageUrl: string,
  metadata: { title: string; description: string },
  terms: GlossaryTerm[],
  siteUrl: string,
) {
  const setId = `${pageUrl}#defined-terms`;
  return {
    '@context': 'https://schema.org',
    '@type': 'DefinedTermSet',
    '@id': setId,
    name: `Temporal ${metadata.title}`,
    description: metadata.description,
    url: pageUrl,
    hasDefinedTerm: terms.map((term) => ({
      '@type': 'DefinedTerm',
      '@id': `${pageUrl}#${term.id}`,
      url: `${pageUrl}#${term.id}`,
      name: term.name,
      description: term.description,
      inDefinedTermSet: { '@id': setId },
      ...(term.link && { subjectOf: { '@type': 'WebPage', url: absoluteUrl(term.link, siteUrl) } }),
    })),
  };
}
