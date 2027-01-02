const { describe, it } = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  ALERT_THRESHOLDS,
  DAILY_LAUNCH_BUDGET,
  LIVE_SCRIPT,
  ORPHAN_AFTER_MS,
  RESULT_PREFIX,
  alertsFor,
  availablePatterns,
  clearedCookie,
  parseLaunch,
  parseResultLine,
  readCookie,
  reapAction,
  runCookie,
  sameOrigin,
  signToken,
  slackText,
  statFields,
  statsKeys,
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

  it('loads the scheduled monitor', () => {
    const url = JSON.stringify(`file://${__dirname}/pattern-runner/monitor.mjs`);
    const script = `import(${url}).then((m) => { if (typeof m.POST !== 'function') process.exit(1); });`;
    execFileSync(process.execPath, ['--no-experimental-require-module', '-e', script], { stdio: 'pipe' });
  });
});

describe('LIVE_SCRIPT run', () => {
  // Runs the whole script against a stub temporal CLI, from the repository
  // root with a relative manifest path, the way startRun() calls it.
  it('runs the Worker and starter from the workdir and reports the status', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pattern-runner-'));
    const bin = path.join(root, 'bin');
    const sample = path.join(root, 'sample', 'saga');
    fs.mkdirSync(bin);
    fs.mkdirSync(sample, { recursive: true });
    fs.mkdirSync(path.join(root, 'app'));
    const stub = (name, body) => fs.writeFileSync(path.join(bin, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
    stub(
      'temporal',
      [
        'case "$1 $2" in',
        '  "server start-dev") exec sleep 1 ;;',
        '  "operator cluster") exit 0 ;;',
        `  "workflow list") echo '[{"execution":{"workflowId":"saga-1"}}]' ;;`,
        `  "workflow describe") echo '{"workflowExecutionInfo":{"status":"WORKFLOW_EXECUTION_STATUS_FAILED"}}' ;;`,
        'esac',
      ].join('\n')
    );
    // macOS has no timeout(1); the script only needs it to run the command.
    stub('timeout', 'shift\nexec "$@"');
    fs.writeFileSync(
      path.join(sample, 'runner.json'),
      JSON.stringify({
        workdir: 'app',
        worker: 'echo "worker in $(basename "$PWD")"',
        starter: 'echo starter ran',
        expect: { status: 'FAILED' },
      })
    );
    fs.writeFileSync(path.join(root, 'live.sh'), LIVE_SCRIPT);

    const output = execFileSync('bash', [path.join(root, 'live.sh'), 'sample/saga/runner.json'], {
      cwd: root,
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
      encoding: 'utf8',
      timeout: 30000,
    });
    fs.rmSync(root, { recursive: true, force: true });

    assert.match(output, /\[worker\] worker in app/);
    assert.match(output, /\[starter\] starter ran/);
    const line = output.split('\n').find((l) => l.startsWith(RESULT_PREFIX));
    assert.deepStrictEqual(parseResultLine(line), { status: 'FAILED', expected: 'FAILED', workflowId: 'saga-1' });
  });
});

describe('monitor counters', () => {
  it('keys counters by UTC hour and day', () => {
    assert.deepStrictEqual(statsKeys(Date.UTC(2027, 0, 1, 5, 59)), {
      hour: 'stats:2027-01-01T05',
      day: 'stats:2027-01-01',
    });
  });

  it('counts launches, refusals, mismatched results, and stops', () => {
    assert.deepStrictEqual(statFields('sandbox_created'), ['launch']);
    assert.deepStrictEqual(statFields('launch_denied', { reason: 'quota' }), ['deny:quota']);
    assert.deepStrictEqual(statFields('run_completed', { status: 'FAILED', expected: 'FAILED' }), ['completed']);
    assert.deepStrictEqual(statFields('run_completed', { status: 'COMPLETED', expected: 'FAILED' }), [
      'completed',
      'mismatch',
    ]);
    assert.deepStrictEqual(statFields('sandbox_stopped', { why: 'orphan' }), ['stopped:orphan']);
    assert.deepStrictEqual(statFields('monitor'), []);
  });
});

describe('reapAction', () => {
  const now = Date.UTC(2027, 0, 1, 12);
  it('deletes stopped sandboxes', () => {
    assert.strictEqual(reapAction({ status: 'stopped', createdAt: now }, now), 'delete');
    assert.strictEqual(reapAction({ status: 'failed', createdAt: now }, now), 'delete');
  });
  it('leaves running and stopping sandboxes inside their timeout', () => {
    assert.strictEqual(reapAction({ status: 'running', createdAt: now - 60000 }, now), null);
    assert.strictEqual(reapAction({ status: 'stopping', createdAt: now - 10 * ORPHAN_AFTER_MS }, now), null);
  });
  it('stops a sandbox that ran past its timeout', () => {
    assert.strictEqual(reapAction({ status: 'running', createdAt: now - ORPHAN_AFTER_MS - 1 }, now), 'stop');
  });
});

describe('alertsFor', () => {
  const kinds = (input) => alertsFor(input).map((a) => a.kind);
  it('is quiet below every threshold', () => {
    assert.deepStrictEqual(kinds({ hour: { launch: '10', completed: '9', 'deny:quota': '2' }, day: {} }), []);
  });
  it('alerts on each threshold', () => {
    const t = ALERT_THRESHOLDS;
    assert.deepStrictEqual(kinds({ hour: { mismatch: String(t.mismatch) }, day: {} }), ['mismatch']);
    assert.deepStrictEqual(kinds({ hour: { 'deny:sandbox_error': '1', 'deny:no_base': '2' }, day: {} }), ['errors']);
    assert.deepStrictEqual(kinds({ hour: { launch: String(t.launches) }, day: {} }), ['launches']);
    assert.deepStrictEqual(kinds({ hour: { 'deny:cap': '20', 'deny:bot': '30' }, day: {} }), ['refusals']);
  });
  it('alerts once a day when the budget is used up', () => {
    const [alert] = alertsFor({ hour: {}, day: { 'deny:daily_budget': '1' } });
    assert.strictEqual(alert.kind, 'budget');
    assert.strictEqual(alert.daily, true);
    assert.match(alert.text, new RegExp(String(DAILY_LAUNCH_BUDGET)));
  });
  it('alerts for each language with no base sandbox', () => {
    assert.deepStrictEqual(kinds({ hour: {}, day: {}, missingBases: ['typescript'] }), ['no_base:typescript']);
  });
  it('formats a Slack message', () => {
    assert.strictEqual(
      slackText([{ text: 'a' }, { text: 'b' }], 'production'),
      '*Design-pattern live runner (production)*\n• a\n• b'
    );
  });
});
