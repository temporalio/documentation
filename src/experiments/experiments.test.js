const { describe, it } = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');

const { experimentCookies, headScript, isBot, parseCookies, pickVariant } = require('./experiments');

const BROWSER =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const URL_PLAIN = 'https://docs.temporal.io/workflows';

const EXPERIMENT = {
  key: 'label-test',
  description: 'test',
  enabled: true,
  variants: [
    { name: 'control', weight: 50 },
    { name: 'treatment', weight: 50 },
  ],
  exposureSelector: '.x',
};

function cookies(options) {
  return experimentCookies({ url: URL_PLAIN, userAgent: BROWSER, experiments: [EXPERIMENT], ...options });
}

describe('pickVariant', () => {
  it('splits by weight', () => {
    assert.strictEqual(
      pickVariant(EXPERIMENT, () => 0),
      'control'
    );
    assert.strictEqual(
      pickVariant(EXPERIMENT, () => 0.49),
      'control'
    );
    assert.strictEqual(
      pickVariant(EXPERIMENT, () => 0.5),
      'treatment'
    );
    assert.strictEqual(
      pickVariant(EXPERIMENT, () => 0.999),
      'treatment'
    );
  });

  it('never picks a zero-weight variant', () => {
    const experiment = {
      ...EXPERIMENT,
      variants: [
        { name: 'control', weight: 100 },
        { name: 'treatment', weight: 0 },
      ],
    };
    assert.strictEqual(
      pickVariant(experiment, () => 0.999),
      'control'
    );
  });
});

describe('parseCookies', () => {
  it('reads names and values and keeps the first duplicate', () => {
    assert.deepStrictEqual(parseCookies('a=1; docs-exp-x=b; a=2'), { a: '1', 'docs-exp-x': 'b' });
    assert.deepStrictEqual(parseCookies(null), {});
  });
});

describe('experimentCookies', () => {
  it('assigns a new visitor', () => {
    assert.deepStrictEqual(cookies({ random: () => 0.7 }), [
      'docs-exp-label-test=treatment; Path=/; Max-Age=7776000; SameSite=Lax; Secure',
    ]);
  });

  it('keeps a valid existing assignment', () => {
    assert.deepStrictEqual(cookies({ cookieHeader: 'docs-exp-label-test=control', random: () => 0.7 }), []);
  });

  it('reassigns an invalid value', () => {
    assert.deepStrictEqual(cookies({ cookieHeader: 'docs-exp-label-test=gone', random: () => 0 }), [
      'docs-exp-label-test=control; Path=/; Max-Age=7776000; SameSite=Lax; Secure',
    ]);
  });

  it('lets a query parameter force a variant', () => {
    assert.deepStrictEqual(
      cookies({ cookieHeader: 'docs-exp-label-test=control', url: `${URL_PLAIN}?docs-exp-label-test=treatment` }),
      ['docs-exp-label-test=treatment; Path=/; Max-Age=7776000; SameSite=Lax; Secure']
    );
    assert.deepStrictEqual(
      cookies({ cookieHeader: 'docs-exp-label-test=treatment', url: `${URL_PLAIN}?docs-exp-label-test=treatment` }),
      []
    );
  });

  it('ignores a query parameter that names no variant', () => {
    assert.deepStrictEqual(
      cookies({ cookieHeader: 'docs-exp-label-test=control', url: `${URL_PLAIN}?docs-exp-label-test=nope` }),
      []
    );
  });

  it('does not assign bots', () => {
    assert.deepStrictEqual(cookies({ userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' }), []);
    assert.deepStrictEqual(cookies({ userAgent: null }), []);
  });

  it('removes cookies for experiments that are not enabled', () => {
    const disabled = { ...EXPERIMENT, enabled: false };
    assert.deepStrictEqual(
      experimentCookies({
        url: URL_PLAIN,
        userAgent: BROWSER,
        cookieHeader: 'docs-exp-label-test=treatment; docs-exp-old=x; other=1',
        experiments: [disabled],
      }),
      [
        'docs-exp-label-test=; Path=/; Max-Age=0; SameSite=Lax; Secure',
        'docs-exp-old=; Path=/; Max-Age=0; SameSite=Lax; Secure',
      ]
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
