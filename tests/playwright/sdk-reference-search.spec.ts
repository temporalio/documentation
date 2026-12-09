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
  await expect(page.getByRole('region', { name: 'SDK API Reference' })).toHaveCount(0);
});
