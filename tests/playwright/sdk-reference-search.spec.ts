import { expect, test } from '@playwright/test';
import { ALGOLIA_INDEX_NAME, ALGOLIA_SDK_REFERENCE_INDEX_NAME } from '../../src/constants/algolia';

test('docs search still returns hits when the SDK reference index is unavailable', async ({ page }) => {
  const query = 'activity retries';
  const title = 'Activity retries';
  let referenceRequests = 0;

  await page.route(/\/1\/indexes\/(?:\*|%2A)\/queries/, async (route) => {
    const { requests } = route.request().postDataJSON();
    if (requests.some(({ indexName }) => indexName === ALGOLIA_SDK_REFERENCE_INDEX_NAME)) {
      referenceRequests++;
      await route.fulfill({ status: 404, json: { message: 'Reference index unavailable' } });
      return;
    }

    await route.fulfill({
      json: {
        results: requests.map(() => ({
          index: ALGOLIA_INDEX_NAME,
          query,
          params: '',
          hits: [{
            objectID: 'activity-retries',
            type: 'lvl1',
            hierarchy: { lvl1: title },
            _highlightResult: { hierarchy: { lvl1: { value: title } } },
            url: 'https://docs.temporal.io/encyclopedia/retry-policies',
          }],
          nbHits: 1,
          page: 0,
          nbPages: 1,
          hitsPerPage: 50,
          processingTimeMS: 1,
        })),
      },
    });
  });

  await page.goto(`/search?q=${encodeURIComponent(query)}`);
  await expect.poll(() => referenceRequests).toBeGreaterThan(0);
  await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: /^(Python|TypeScript) SDK reference$/ })).toHaveCount(0);
});

test('exact symbols and SDK filters prioritize reference results', async ({ page }) => {
  const docsTitle = 'Run a Worker';
  const matchingSymbol = 'worker.Worker.create';
  const relatedSymbol = 'worker.NativeConnection.create';
  const goSymbol = 'worker.New';
  const rustSymbol = 'temporalio_sdk::Worker::run';
  const registryUrls = new Map([
    [goSymbol, 'https://pkg.go.dev/go.temporal.io/sdk/worker#New'],
    [rustSymbol, 'https://docs.rs/temporalio-sdk/latest/temporalio_sdk/struct.Worker.html#method.run'],
  ]);
  const symbols = {
    dotnet: ['Temporalio.Client.TemporalClient.StartWorkflowAsync'],
    go: [goSymbol],
    php: ['Temporal\\Client\\WorkflowClientInterface::start'],
    python: ['temporalio.worker.Worker'],
    ruby: ['Temporalio::Client#start_workflow'],
    rust: [rustSymbol],
    typescript: [relatedSymbol, matchingSymbol],
  };

  await page.route(/\/1\/indexes\/(?:\*|%2A)\/queries/, async (route) => {
    await route.fulfill({
      json: {
        results: route.request().postDataJSON().requests.map(({ indexName, params, query: requestQuery, facetFilters, minWordSizefor1Typo }) => {
          const searchParams = new URLSearchParams(params);
          const query = requestQuery ?? searchParams.get('query') ?? '';
          const filters = JSON.stringify(facetFilters ?? searchParams.get('facetFilters'));
          const isReference = indexName === ALGOLIA_SDK_REFERENCE_INDEX_NAME;
          const typoThreshold = minWordSizefor1Typo ?? searchParams.get('minWordSizefor1Typo');
          expect(typoThreshold === null ? null : Number(typoThreshold)).toBe(isReference ? 6 : null);
          const language = Object.keys(symbols).find((id) => filters.includes('sdk_language:' + id));
          const hits = isReference
            ? (symbols[language] ?? []).map((symbol) => ({
                  objectID: symbol,
                  symbol,
                  _highlightResult: { symbol: { value: symbol } },
                  url: registryUrls.get(symbol) ?? `https://${language}.temporal.io/api/#${symbol}`,
                }))
            : [docsTitle, 'Configure a Worker', 'Deploy a Worker'].map((title, index) => ({
                objectID: `worker-doc-${index}`,
                type: 'lvl1',
                hierarchy: { lvl1: title },
                _highlightResult: { hierarchy: { lvl1: { value: title } } },
                url: `https://docs.temporal.io/develop/typescript/workers/${index}`,
              }));
          return {
            index: indexName,
            query,
            params: '',
            hits,
            nbHits: hits.length,
            page: 0,
            nbPages: 1,
            hitsPerPage: 8,
            processingTimeMS: 1,
          };
        }),
      },
    });
  });

  await page.addInitScript(() => localStorage.setItem('temporal-docs-include-sdk-references', 'false'));
  await page.goto('/search?q=worker.create');
  const typescript = page.getByRole('region', { name: 'TypeScript SDK reference' });
  const python = page.getByRole('region', { name: 'Python SDK reference' });
  const docsResult = page.getByRole('link', { name: docsTitle, exact: true });
  const exact = typescript.getByRole('link', { name: matchingSymbol, exact: true });
  const related = typescript.getByRole('link', { name: relatedSymbol, exact: true });

  await expect(exact).toBeVisible();
  await expect(typescript.getByText('typescript.temporal.io', { exact: true })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Include SDK references' })).toHaveCount(0);
  await expect(exact).toHaveAccessibleDescription('External site');
  await expect(exact.locator('.sdk-reference-external-icon svg')).toBeVisible();
  await expect(python).toBeVisible();
  await expect(related).toHaveCount(0);
  expect(await exact.evaluate((link) =>
    Boolean(link.compareDocumentPosition(document.querySelector('.search-page-result')) & Node.DOCUMENT_POSITION_FOLLOWING)
  )).toBe(true);
  await typescript.getByRole('button', { name: 'Show more TypeScript results' }).click();
  await expect(related).toBeVisible();

  await page.keyboard.press('Control+k');
  const modal = page.getByRole('dialog', { name: 'Search documentation' });
  await modal.getByRole('combobox').fill('worker.create');
  const modalReference = modal.getByRole('group', { name: 'TypeScript SDK reference' });
  const modalMatch = modalReference.getByRole('option', { name: matchingSymbol, exact: true });
  await expect(modalMatch).toHaveAccessibleDescription('External site');
  await expect(modalReference.getByText('typescript.temporal.io', { exact: true })).toBeVisible();
  await expect(modal.getByRole('checkbox', { name: 'Include SDK references' })).toHaveCount(0);
  await expect(modalMatch.locator('.sdk-reference-external-icon svg')).toBeVisible();
  await expect(modalReference.getByRole('option', { name: 'See more TypeScript results' }))
    .not.toHaveAttribute('aria-description', 'External site');
  await modal.getByRole('combobox').press('Escape');

  await page.getByRole('searchbox').fill('worker');
  await expect(docsResult).toBeVisible();
  await expect(docsResult.locator('.sdk-reference-external-icon')).toHaveCount(0);
  await expect.poll(() => docsResult.evaluate((link) =>
    Boolean(link.compareDocumentPosition(document.getElementById('typescript-reference')) & Node.DOCUMENT_POSITION_FOLLOWING)
  )).toBe(true);

  const docsBeforeReference = (scope: typeof page | typeof modal) => scope
    .getByRole(scope === page ? 'region' : 'group', { name: 'TypeScript SDK reference' })
    .evaluate((reference) => {
      const container = reference.closest('[role="dialog"]') ?? document;
      return [...container.querySelectorAll('.search-page-result, [data-search-hit-id]')].filter(
        (hit) => !hit.closest('.sdk-reference-modal, .sdk-reference-panel') &&
          Boolean(hit.compareDocumentPosition(reference) & Node.DOCUMENT_POSITION_FOLLOWING)
      ).length;
    });

  const typescriptFilter = page.getByRole('checkbox', { name: 'TypeScript', exact: true });
  await expect.poll(() => docsBeforeReference(page)).toBe(3);
  await typescriptFilter.check();
  await expect.poll(() => docsBeforeReference(page)).toBe(2);
  await expect(python).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Deploy a Worker', exact: true })).toBeVisible();
  await typescriptFilter.uncheck();
  await expect.poll(() => docsBeforeReference(page)).toBe(3);

  await page.keyboard.press('Control+k');
  await modal.getByRole('combobox').fill('worker');
  await expect.poll(() => docsBeforeReference(modal)).toBe(3);
  await modal.getByRole('checkbox', { name: 'TypeScript', exact: true }).check();
  await expect.poll(() => docsBeforeReference(modal)).toBe(2);
  await expect(modal.getByRole('option', { name: 'Deploy a Worker', exact: true })).toBeVisible();

  await modal.getByRole('checkbox', { name: 'TypeScript', exact: true }).uncheck();
  await modal.getByRole('combobox').press('Escape');

  await page.getByRole('searchbox').fill('Client#start_workflow');
  const rubyReference = page.getByRole('region', { name: 'Ruby SDK reference' });
  await expect(rubyReference.getByRole('link', { name: 'Temporalio::Client#start_workflow' })).toBeVisible();
  await expect.poll(() => rubyReference.evaluate((reference) =>
    Boolean(reference.compareDocumentPosition(document.querySelector('.search-page-result')) & Node.DOCUMENT_POSITION_FOLLOWING)
  )).toBe(true);

  for (const { label, query, symbol, hostname } of [
    { label: 'Go', query: 'worker.new', symbol: goSymbol, hostname: 'pkg.go.dev' },
    { label: 'Rust', query: 'Worker::run', symbol: rustSymbol, hostname: 'docs.rs' },
  ]) {
    await page.getByRole('searchbox').fill(query);
    const reference = page.getByRole('region', { name: `${label} SDK reference` });
    const hit = reference.getByRole('link', { name: symbol, exact: true });
    await expect(reference.getByText(hostname, { exact: true })).toBeVisible();
    await expect(hit).toHaveAttribute('href', registryUrls.get(symbol)!);
    await expect(hit).toHaveAccessibleDescription('External site');
    await expect.poll(() => reference.evaluate((section) =>
      Boolean(section.compareDocumentPosition(document.querySelector('.search-page-result')) & Node.DOCUMENT_POSITION_FOLLOWING)
    )).toBe(true);

    const filter = page.getByRole('checkbox', { name: label, exact: true });
    await filter.check();
    await expect(hit).toBeVisible();
    await expect(page.getByRole('region', { name: 'TypeScript SDK reference' })).toHaveCount(0);
    await filter.uncheck();
  }
});
