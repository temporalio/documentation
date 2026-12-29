import { expect, test, type Page } from '@playwright/test';
import { ALGOLIA_SDK_REFERENCE_INDEX_NAME } from '../../src/constants/algolia';

const exposure = 'Docs Search Results Shown';
const filterChange = 'Docs Search SDK Filter Changed';
const moreResults = 'Docs Search More SDK Results Clicked';
const resultClick = 'Search Result Clicked';

type AnalyticsEvent = { name: string; properties: Record<string, unknown> };

async function mockSearch(page: Page, baseURL: string, consent: boolean) {
  const events: AnalyticsEvent[] = [];
  await page.exposeFunction('captureSearchEvent', (event: AnalyticsEvent) => events.push(event));
  await page.addInitScript((analytics) => {
    localStorage.setItem('consent', JSON.stringify({ decided: true, necessary: true, analytics, advertising: false }));
    Object.assign(window, {
      amplitude: {
        track: (name: string, properties: Record<string, unknown>) =>
          (window as any).captureSearchEvent({ name, properties }),
      },
    });
  }, consent);
  // Keep even consented test traffic out of the real analytics services.
  await page.route(
    (url) => url.origin !== new URL(baseURL).origin,
    (route) => route.abort()
  );
  await page.route(/\/1\/indexes\/(?:\*|%2A)\/queries/, (route) =>
    route.fulfill({
      json: {
        results: route
          .request()
          .postDataJSON()
          .requests.map(({ indexName, params, query, facetFilters }) => {
            const searchParams = new URLSearchParams(params);
            const text = query ?? searchParams.get('query') ?? '';
            const filters = JSON.stringify(facetFilters ?? searchParams.get('facetFilters'));
            const sdk = indexName === ALGOLIA_SDK_REFERENCE_INDEX_NAME;
            const hits = sdk
              ? filters.includes('sdk_language:go')
                ? ['New', 'NewWorkflowReplayer'].map((name) => ({
                    objectID: 'go:/go.temporal.io/sdk/worker#' + name,
                    url: 'https://pkg.go.dev/go.temporal.io/sdk/worker#' + name,
                    symbol: 'worker.' + name,
                    _highlightResult: { symbol: { value: 'worker.' + name } },
                  }))
                : []
              : [
                  {
                    objectID: 'worker-doc',
                    url: new URL('/develop/go/workers/run-worker-process', baseURL).href,
                    type: 'lvl1',
                    hierarchy: { lvl1: 'Run a Worker' },
                    _highlightResult: { hierarchy: { lvl1: { value: 'Run a Worker' } } },
                  },
                ];
            return {
              index: indexName,
              query: text,
              hits,
              nbHits: hits.length,
              page: 0,
              nbPages: 1,
              hitsPerPage: 8,
              params: '',
            };
          }),
      },
    })
  );
  return events;
}

test('joins settled searches, filter changes, expanded results, and clicks on the search page', async ({
  page,
  baseURL,
}) => {
  const events = await mockSearch(page, baseURL!, true);
  await page.goto('/search?q=run+worker');
  await expect.poll(() => events.filter((event) => event.name === exposure).length).toBe(1);
  const first = events.find((event) => event.name === exposure)!.properties;
  expect(first).toMatchObject({ surface: 'page', query_kind: 'text', query_number: 1, sdk_results_shown: 2 });
  const searchId = first.search_id;

  await page.getByRole('searchbox').fill('worker.Ne');
  await page.getByRole('searchbox').fill('worker.New');
  const go = page.getByRole('region', { name: 'Go SDK reference' });
  await expect(go.getByRole('link', { name: 'worker.New', exact: true })).toBeVisible();
  await expect.poll(() => events.filter((event) => event.name === exposure).length).toBe(2);
  expect(events.filter((event) => event.name === exposure).at(-1)?.properties).toMatchObject({
    search_id: searchId,
    query_kind: 'symbol',
    query_number: 2,
    sdk_results_shown: 1,
    promoted_sdk_languages: ['go'],
  });

  await page.getByRole('checkbox', { name: 'Go', exact: true }).check();
  await expect
    .poll(() => events.find((event) => event.name === filterChange)?.properties)
    .toMatchObject({
      search_id: searchId,
      action: 'select',
      sdk_language: 'go',
      selected_sdk_languages: ['go'],
    });
  await go.getByRole('button', { name: 'Show more Go results' }).click();
  await expect
    .poll(() => events.find((event) => event.name === moreResults)?.properties)
    .toMatchObject({
      search_id: searchId,
      action: 'expand',
      sdk_language: 'go',
    });
  await go.getByRole('link', { name: 'worker.New', exact: true }).click({ noWaitAfter: true });
  await expect
    .poll(() => events.find((event) => event.name === resultClick)?.properties)
    .toMatchObject({
      search_id: searchId,
      query_number: 2,
      sdk_language: 'go',
      result_type: 'sdk_reference',
      promoted: true,
      first_click: true,
      displayed_position: 1,
      elapsed_ms: expect.any(Number),
    });
});

test('continues a modal SDK search when See more opens the full page', async ({ page, baseURL }) => {
  const events = await mockSearch(page, baseURL!, true);
  await page.goto('/search');
  await page.getByRole('button', { name: /^Search\b/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Search documentation' });
  await dialog.getByRole('combobox').fill('worker.New');
  await dialog.getByRole('option', { name: 'See more Go results' }).click();
  await expect
    .poll(() => events.some((event) => event.name === exposure && event.properties.surface === 'page'))
    .toBe(true);
  const modal = events.find((event) => event.name === exposure && event.properties.surface === 'modal')!.properties;
  const fullPage = events.find((event) => event.name === exposure && event.properties.surface === 'page')!.properties;
  expect(fullPage).toMatchObject({ search_id: modal.search_id, query_number: 1, result_set: 2 });
  expect(events.find((event) => event.name === moreResults)?.properties).toMatchObject({
    search_id: modal.search_id,
    action: 'open_search_page',
    sdk_language: 'go',
  });
  await page
    .getByRole('region', { name: 'Go SDK reference' })
    .getByRole('link', { name: 'worker.New', exact: true })
    .click({ noWaitAfter: true });
  await expect
    .poll(() => events.find((event) => event.name === resultClick)?.properties)
    .toMatchObject({
      search_id: modal.search_id,
      surface: 'page',
      first_click: true,
    });
});

test('skips search analytics when the reader declines consent', async ({ page, baseURL }) => {
  const events = await mockSearch(page, baseURL!, false);
  await page.goto('/search?q=worker.New');
  await page.getByRole('checkbox', { name: 'Go', exact: true }).check();
  const go = page.getByRole('region', { name: 'Go SDK reference' });
  await go.getByRole('button', { name: 'Show more Go results' }).click();
  await expect(go.getByRole('link', { name: 'worker.NewWorkflowReplayer', exact: true })).toBeVisible();
  await go.getByRole('link', { name: 'worker.New', exact: true }).click({ noWaitAfter: true });
  expect(events).toEqual([]);
});
