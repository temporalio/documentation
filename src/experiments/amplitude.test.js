const { describe, it } = require('node:test');
const assert = require('node:assert');

const { Experiment } = require('@amplitude/experiment-node-server');
const { flagStatesFromClient, loadFlagStates, servableVariants } = require('./amplitude');

const KEY = 'docs-exp-label-test';
const EXPERIMENT = { key: 'label-test', enabled: true, variants: ['control', 'treatment'], exposureSelector: '.x' };

// The engine buckets on hash % 100 for allocation and floor(hash / 100) for
// distribution, so distribution ranges span 0 to 42949673.
const HALF = 21474837;
const FULL = 42949673;

// A local evaluation flag config in the shape Amplitude serves (v2).
function flagConfig({ allocation = [0, 100], selector = ['context', 'user', 'device_id'], segments } = {}) {
  return {
    key: KEY,
    metadata: { deployed: true, evaluationMode: 'local', flagType: 'experiment', flagVersion: 1 },
    variants: {
      off: { key: 'off', metadata: { default: true } },
      control: { key: 'control', value: 'control' },
      treatment: { key: 'treatment', value: 'treatment' },
    },
    segments: segments || [
      {
        metadata: { segmentName: 'All Other Users' },
        variant: 'off',
        bucket: {
          selector,
          salt: 'test-salt',
          allocations: [
            {
              range: allocation,
              distributions: [
                { variant: 'control', range: [0, HALF] },
                { variant: 'treatment', range: [HALF, FULL] },
              ],
            },
          ],
        },
      },
    ],
  };
}

describe('servableVariants', () => {
  it('lists the variants a running flag can serve', () => {
    assert.deepStrictEqual(servableVariants(flagConfig(), EXPERIMENT.variants), ['control', 'treatment']);
  });

  it('is empty for a missing flag or a 0% rollout', () => {
    assert.deepStrictEqual(servableVariants(undefined, EXPERIMENT.variants), []);
    assert.deepStrictEqual(servableVariants(flagConfig({ allocation: [0, 0] }), EXPERIMENT.variants), []);
  });

  it('counts a segment that serves one variant to everyone', () => {
    const flag = flagConfig({ segments: [{ variant: 'treatment' }] });
    assert.deepStrictEqual(servableVariants(flag, EXPERIMENT.variants), ['treatment']);
  });

  it('ignores variants the registry does not list', () => {
    assert.deepStrictEqual(servableVariants(flagConfig(), ['control']), ['control']);
  });
});

// These run the real SDK's evaluation engine on a config put straight into its
// cache, without starting it, so nothing goes over the network.
describe('flagStatesFromClient', () => {
  async function stateFor(flag) {
    const client = Experiment.initializeLocal('test-deployment-key');
    await client.cache.putAll(flag ? { [KEY]: flag } : {});
    return flagStatesFromClient(client)(EXPERIMENT);
  }

  function split(state, runs = 4000) {
    const counts = {};
    for (let i = 0; i < runs; i++) {
      const variant = state.assign();
      counts[variant] = (counts[variant] || 0) + 1;
    }
    return counts;
  }

  it('splits random readers between the variants', async () => {
    const counts = split(await stateFor(flagConfig()));
    assert.deepStrictEqual(Object.keys(counts).sort(), ['control', 'treatment']);
    assert.ok(counts.control > 1700 && counts.control < 2300, JSON.stringify(counts));
  });

  it('buckets when the flag uses user_id instead of device_id', async () => {
    const counts = split(await stateFor(flagConfig({ selector: ['context', 'user', 'user_id'] })));
    assert.ok(counts.control > 1700 && counts.control < 2300, JSON.stringify(counts));
  });

  it('allocates only part of the readers under a partial rollout', async () => {
    const counts = split(await stateFor(flagConfig({ allocation: [0, 20] })));
    assert.ok(counts.null > 3000 && counts.null < 3400, JSON.stringify(counts));
  });

  it('reports a 0% rollout or a missing flag as off', async () => {
    assert.deepStrictEqual((await stateFor(flagConfig({ allocation: [0, 0] }))).variants, []);
    assert.deepStrictEqual((await stateFor(null)).variants, []);
  });
});

describe('loadFlagStates', () => {
  it('returns null without a deployment key', async () => {
    assert.strictEqual(await loadFlagStates({ deploymentKey: undefined, timeoutMs: 10 }), null);
  });
});
