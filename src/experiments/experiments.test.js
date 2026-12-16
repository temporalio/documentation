const { describe, it } = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');

const { experimentCookies, headScript, isBot, parseCookies, unavailableFlagState } = require('./experiments');

const BROWSER =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const URL_PLAIN = 'https://docs.temporal.io/workflows';
const COOKIE = 'docs-exp-label-test';

const EXPERIMENT = {
  key: 'label-test',
  description: 'test',
  enabled: true,
  variants: ['control', 'treatment'],
  exposureSelector: '.x',
};

function set(value) {
  return `${COOKIE}=${value}; Path=/; Max-Age=7776000; SameSite=Lax; Secure`;
}
const EXPIRE = `${COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure`;

// A flag that serves both variants and assigns `assigned` on evaluation.
function flagOn(assigned, variants = ['control', 'treatment']) {
  return () => ({ available: true, variants, assign: () => assigned });
}
const flagOff = () => ({ available: true, variants: [], assign: () => null });

function cookies(options) {
  return experimentCookies({
    url: URL_PLAIN,
    userAgent: BROWSER,
    flagState: flagOn('treatment'),
    experiments: [EXPERIMENT],
    ...options,
  });
}

describe('parseCookies', () => {
  it('reads names and values and keeps the first duplicate', () => {
    assert.deepStrictEqual(parseCookies('a=1; docs-exp-x=b; a=2'), { a: '1', 'docs-exp-x': 'b' });
    assert.deepStrictEqual(parseCookies(null), {});
  });
});

describe('experimentCookies', () => {
  describe('flag on', () => {
    it('assigns a new reader the evaluated variant', () => {
      assert.deepStrictEqual(cookies({}), [set('treatment')]);
    });

    it('marks a reader the flag does not allocate', () => {
      assert.deepStrictEqual(cookies({ flagState: flagOn(null) }), [set('none')]);
    });

    it('marks a reader given a variant the flag state does not list', () => {
      assert.deepStrictEqual(cookies({ flagState: flagOn('surprise') }), [set('none')]);
    });

    it('keeps a variant the flag still serves, and the none marker', () => {
      assert.deepStrictEqual(cookies({ cookieHeader: `${COOKIE}=control`, flagState: flagOn('treatment') }), []);
      assert.deepStrictEqual(cookies({ cookieHeader: `${COOKIE}=none` }), []);
    });

    it('reassigns a variant the flag no longer serves', () => {
      assert.deepStrictEqual(
        cookies({ cookieHeader: `${COOKIE}=treatment`, flagState: flagOn('control', ['control']) }),
        [set('control')]
      );
      assert.deepStrictEqual(cookies({ cookieHeader: `${COOKIE}=gone` }), [set('treatment')]);
    });

    it('does not assign bots', () => {
      assert.deepStrictEqual(cookies({ userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' }), []);
      assert.deepStrictEqual(cookies({ userAgent: null }), []);
    });
  });

  describe('flag off', () => {
    it('removes an existing cookie and assigns nobody', () => {
      assert.deepStrictEqual(cookies({ cookieHeader: `${COOKIE}=treatment`, flagState: flagOff }), [EXPIRE]);
      assert.deepStrictEqual(cookies({ cookieHeader: `${COOKIE}=none`, flagState: flagOff }), [EXPIRE]);
      assert.deepStrictEqual(cookies({ flagState: flagOff }), []);
    });
  });

  describe('flag configs unavailable', () => {
    it('keeps existing cookies and assigns nobody', () => {
      assert.deepStrictEqual(cookies({ cookieHeader: `${COOKIE}=treatment`, flagState: unavailableFlagState }), []);
      assert.deepStrictEqual(cookies({ flagState: unavailableFlagState }), []);
    });
  });

  describe('query parameter override', () => {
    it('forces a variant whatever the flag says', () => {
      const url = `${URL_PLAIN}?${COOKIE}=treatment`;
      for (const flagState of [flagOn('control'), flagOff, unavailableFlagState]) {
        assert.deepStrictEqual(cookies({ url, cookieHeader: `${COOKIE}=control`, flagState }), [set('treatment')]);
      }
      assert.deepStrictEqual(cookies({ url, cookieHeader: `${COOKIE}=treatment` }), []);
    });

    it('ignores a value that names no variant', () => {
      assert.deepStrictEqual(
        cookies({
          url: `${URL_PLAIN}?${COOKIE}=nope`,
          cookieHeader: `${COOKIE}=control`,
          flagState: flagOn('treatment'),
        }),
        []
      );
    });
  });

  it('removes cookies for experiments that are not enabled', () => {
    assert.deepStrictEqual(
      cookies({
        cookieHeader: `${COOKIE}=treatment; docs-exp-old=x; other=1`,
        experiments: [{ ...EXPERIMENT, enabled: false }],
      }),
      [EXPIRE, 'docs-exp-old=; Path=/; Max-Age=0; SameSite=Lax; Secure']
    );
  });
});

describe('isBot', () => {
  it('matches crawlers and agents but not browsers', () => {
    assert.strictEqual(isBot(BROWSER), false);
    for (const userAgent of [
      'Mozilla/5.0 (compatible; bingbot/2.0)',
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0)',
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0',
      'curl/8.7.1',
    ]) {
      assert.strictEqual(isBot(userAgent), true, userAgent);
    }
  });
});

describe('headScript', () => {
  function run({ search = '', cookie = '' }) {
    const attributes = {};
    let documentCookie = cookie;
    const document = {
      documentElement: {
        setAttribute: (name, value) => {
          attributes[name] = value;
        },
      },
      get cookie() {
        return documentCookie;
      },
      set cookie(value) {
        documentCookie = value.split(';')[0];
      },
    };
    // In a browser, `window` is the global object.
    const context = { document, location: { search }, URLSearchParams };
    context.window = context;
    vm.runInNewContext(headScript([EXPERIMENT]), context);
    return { attributes, cookie: documentCookie };
  }

  it('copies the cookie onto <html>', () => {
    assert.deepStrictEqual(run({ cookie: 'a=1; docs-exp-label-test=treatment' }).attributes, {
      'data-docs-exp-label-test': 'treatment',
    });
  });

  it('sets nothing without a valid cookie', () => {
    assert.deepStrictEqual(run({}).attributes, {});
    assert.deepStrictEqual(run({ cookie: 'docs-exp-label-test=gone' }).attributes, {});
  });

  it('applies and stores a query parameter override', () => {
    const result = run({ search: '?docs-exp-label-test=control', cookie: 'docs-exp-label-test=treatment' });
    assert.deepStrictEqual(result.attributes, { 'data-docs-exp-label-test': 'control' });
    assert.strictEqual(result.cookie, 'docs-exp-label-test=control');
  });

  it('never throws, because it shares a <script> with the GTM bootstrap', () => {
    const document = {
      documentElement: { setAttribute: () => {} },
      get cookie() {
        throw new Error('SecurityError');
      },
    };
    assert.doesNotThrow(() =>
      vm.runInNewContext(headScript([EXPERIMENT]), { document, window: { location: { search: '' } } })
    );
  });

  it('leaves out disabled experiments', () => {
    assert.match(headScript([{ ...EXPERIMENT, enabled: false }]), /\(\{\}, 7776000\);$/);
  });
});
