const { describe, it } = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');

const {
  LIVE_SCRIPT,
  RESULT_PREFIX,
  availablePatterns,
  clearedCookie,
  parseLaunch,
  parseResultLine,
  readCookie,
  runCookie,
  sameOrigin,
  signToken,
  splitLines,
  sseEvent,
  switchState,
  verifyToken,
} = require('./_pattern-runner-lib');

const SECRET = 'test-secret';
const payload = (overrides = {}) => ({
  run: 'abc123',
  sandbox: 'pattern-run-abc123',
  cmd: 'cmd_1',
  pattern: 'saga',
  language: 'typescript',
  exp: 2_000_000_000_000,
  ...overrides,
});

describe('parseLaunch', () => {
  it('accepts an allowlisted pattern and language', () => {
    assert.deepStrictEqual(parseLaunch({ pattern: 'saga', language: 'typescript' }), {
      pattern: 'saga',
      language: 'typescript',
      manifest: 'typescript-sandbox/src/design-patterns/saga/runner.json',
    });
  });

  it('refuses anything else', () => {
    for (const input of [
      null,
      'saga',
      [],
      {},
      { pattern: 'saga' },
      { pattern: 'saga', language: 'go' },
      { pattern: 'nope', language: 'typescript' },
      { pattern: 'toString', language: 'typescript' },
      { pattern: '__proto__', language: 'typescript' },
      { pattern: 'saga', language: 'constructor' },
      { pattern: 1, language: 'typescript' },
    ]) {
      assert.ok(parseLaunch(input).error, `expected an error for ${JSON.stringify(input)}`);
    }
  });

  it('lists the allowlist by pattern', () => {
    assert.deepStrictEqual(availablePatterns(), { saga: ['typescript'] });
  });
});

describe('switchState', () => {
  it('reads `enabled` in production and `preview` elsewhere', () => {
    const config = { enabled: false, preview: true };
    assert.deepStrictEqual(switchState(config, 'production', false), { enabled: false, reason: 'kill_switch' });
    assert.deepStrictEqual(switchState(config, 'preview', false), { enabled: true });
    assert.deepStrictEqual(switchState(config, 'development', false), { enabled: true });
    assert.deepStrictEqual(switchState({ enabled: true }, 'production', false), { enabled: true });
  });

  it('is off unless the value is literally true', () => {
    for (const config of [undefined, null, 'true', { enabled: 'true' }, { enabled: 1 }, {}]) {
      assert.strictEqual(switchState(config, 'production', false).enabled, false);
    }
  });

  it('is off everywhere once the budget is exceeded', () => {
    assert.deepStrictEqual(switchState({ enabled: true, preview: true }, 'production', true), {
      enabled: false,
      reason: 'budget',
    });
  });
});

describe('run tokens', () => {
  it('round-trips a payload', () => {
    const token = signToken(payload(), SECRET);
    assert.deepStrictEqual(verifyToken(token, SECRET, 1_000), payload());
  });

  it('refuses expired, forged, and malformed tokens', () => {
    const token = signToken(payload({ exp: 5_000 }), SECRET);
    assert.strictEqual(verifyToken(token, SECRET, 5_000), null);
    assert.strictEqual(verifyToken(token, 'other-secret', 1_000), null);

    const [, mac] = signToken(payload(), SECRET).split('.');
    const swapped = `${Buffer.from(JSON.stringify(payload({ sandbox: 'someone-else' }))).toString('base64url')}.${mac}`;
    assert.strictEqual(verifyToken(swapped, SECRET, 1_000), null);

    for (const bad of [null, '', 'x', 'a.b.c', 'abc.def', `${'a'.repeat(3000)}.b`]) {
      assert.strictEqual(verifyToken(bad, SECRET, 1_000), null);
    }
    const noSandbox = signToken({ exp: 2_000_000_000_000, cmd: 'c' }, SECRET);
    assert.strictEqual(verifyToken(noSandbox, SECRET, 1_000), null);
  });
});

describe('cookies', () => {
  it('reads the run cookie among others', () => {
    assert.strictEqual(readCookie('a=1; pattern_runner=tok.en; b=2'), 'tok.en');
    assert.strictEqual(readCookie('a=1'), null);
    assert.strictEqual(readCookie(null), null);
  });

  it('scopes the cookie to the runner API', () => {
    const cookie = runCookie('tok', 300);
    assert.match(cookie, /^pattern_runner=tok; /);
    for (const part of ['Path=/api/pattern-runner', 'Max-Age=300', 'HttpOnly', 'Secure', 'SameSite=Strict']) {
      assert.ok(cookie.includes(part), part);
    }
    assert.match(clearedCookie(), /Max-Age=0/);
  });
});

describe('sameOrigin', () => {
  it('allows requests without an Origin and same-host browsers', () => {
    assert.strictEqual(sameOrigin(null, 'docs.temporal.io'), true);
    assert.strictEqual(sameOrigin('https://docs.temporal.io', 'docs.temporal.io'), true);
  });

  it('refuses other sites', () => {
    assert.strictEqual(sameOrigin('https://evil.example', 'docs.temporal.io'), false);
    assert.strictEqual(sameOrigin('null', 'docs.temporal.io'), false);
  });
});

describe('streaming helpers', () => {
  it('frames server-sent events', () => {
    assert.strictEqual(sseEvent('log', { line: 'a' }), 'event: log\ndata: {"line":"a"}\n\n');
  });

  it('splits chunks into whole lines', () => {
    let state = splitLines('', 'one\ntw');
    assert.deepStrictEqual(state, { lines: ['one'], rest: 'tw' });
    state = splitLines(state.rest, 'o\r\nthree\n');
    assert.deepStrictEqual(state, { lines: ['two', 'three'], rest: '' });
  });

  it('parses only the result line', () => {
    assert.deepStrictEqual(parseResultLine(`${RESULT_PREFIX}{"status":"FAILED","expected":"FAILED"}`), {
      status: 'FAILED',
      expected: 'FAILED',
    });
    assert.strictEqual(parseResultLine('[worker] status FAILED'), null);
    assert.strictEqual(parseResultLine(`${RESULT_PREFIX}not json`), null);
  });
});

describe('LIVE_SCRIPT', () => {
  it('is valid bash', () => {
    execFileSync('bash', ['-n'], { input: LIVE_SCRIPT });
  });

  it('prints the result line the stream looks for', () => {
    assert.ok(LIVE_SCRIPT.includes(`printf '${RESULT_PREFIX}%s\\n'`));
  });
});

describe('endpoint modules', () => {
  // The Vercel Node runtime can't require() ES modules, so an ESM-only
  // dependency loaded with require() crashes every endpoint at startup.
  it('load without require(esm)', () => {
    const script = ['status', 'launch', 'stream', 'stop']
      .map((name) => `require(${JSON.stringify(`${__dirname}/pattern-runner/${name}.js`)});`)
      .join('');
    execFileSync(process.execPath, ['--no-experimental-require-module', '-e', script], { stdio: 'pipe' });
  });
});
