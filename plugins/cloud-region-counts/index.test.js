const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const cloudRegionCountsPlugin = require('./index');
const { countRegionHeadings } = cloudRegionCountsPlugin;

describe('countRegionHeadings', () => {
  it('counts region H4s and skips the geography H3s that group them', () => {
    const source = [
      '<div className="markdown cloud-region-list">',
      '',
      '### North America {/* #gcp-north-america */}',
      '',
      '#### Iowa (`us-central1`) {/* #north-america---iowa-us-central1 */}',
      '',
      '- **Cloud API Code**: `gcp-us-central1`',
      '',
      '#### Oregon (`us-west1`) {/* #north-america---oregon-us-west1 */}',
      '',
      '### Europe {/* #gcp-europe */}',
      '',
      '#### Frankfurt (`europe-west3`) {/* #europe---frankfurt-europe-west3 */}',
      '',
      '</div>',
    ].join('\n');

    assert.strictEqual(countRegionHeadings(source), 3);
  });

  it('ignores headings at other levels and #### that does not start a line', () => {
    const source = [
      '## Regions',
      '### Asia Pacific',
      '##### Not a region',
      'Text with #### in the middle',
      '####NoSpace',
    ].join('\n');

    assert.strictEqual(countRegionHeadings(source), 0);
  });
});

describe('cloudRegionCountsPlugin', () => {
  const siteDir = path.join(__dirname, '..', '..');
  const regionFiles = cloudRegionCountsPlugin.REGION_FILES;
  // A region heading names its region code, such as "#### Iowa (`us-central1`)".
  const regionHeading = /^####\s+.*\(`[a-z0-9-]+`\)/gm;

  it('counts one region per region heading on each region reference page', async () => {
    const plugin = cloudRegionCountsPlugin({ siteDir });
    const { counts } = await plugin.loadContent();
    assert.deepStrictEqual(Object.keys(counts), ['aws', 'gcp', 'azure']);

    for (const [provider, file] of Object.entries(regionFiles)) {
      const source = fs.readFileSync(path.join(siteDir, file), 'utf8');
      const regions = (source.match(regionHeading) || []).length;
      assert.ok(regions > 0, `${file} has no region headings`);
      assert.strictEqual(counts[provider], regions, `${provider} count`);
    }
  });
});
