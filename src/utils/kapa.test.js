const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert');
const { KAPA_SCRIPT_SRC, loadKapa, openKapa, preinitKapa, resetKapaLoader } = require('./kapa');

// Just enough of window and document for the loader: createElement returns a
// script stand-in, and appendChild records it so a test can fire onload or onerror.
function fakeWindow() {
  const appended = [];
  const doc = {
    createElement: (tag) => {
      const el = {
        tag,
        attributes: {},
        setAttribute(name, value) {
          this.attributes[name] = value;
        },
        remove() {
          this.removed = true;
        },
      };
      return el;
    },
    head: { appendChild: (el) => appended.push(el) },
  };
  return { win: { document: doc }, appended };
}

describe('Kapa loader', () => {
  beforeEach(() => resetKapaLoader());

  it('adds the widget script once with its configuration attributes', async () => {
    const { win, appended } = fakeWindow();
    const first = loadKapa(win);
    const second = loadKapa(win);
    assert.strictEqual(first, second);
    assert.strictEqual(appended.length, 1);
    const script = appended[0];
    assert.strictEqual(script.src, KAPA_SCRIPT_SRC);
    assert.strictEqual(script.async, true);
    assert.strictEqual(script.attributes['data-website-id'], '91a88508-9cdc-441f-b1df-37aa9329e6bc');
    assert.strictEqual(script.attributes['data-webmcp-enabled'], 'true');
    assert.match(script.attributes['data-modal-example-questions'], /^What is Temporal\?,How do I get started/);
    script.onload();
    assert.strictEqual(await first, true);
  });

  it('queues open until the widget loads', async () => {
    const { win, appended } = fakeWindow();
    const result = openKapa({ query: 'retries', submit: true }, win);
    assert.strictEqual(typeof win.Kapa, 'function');
    assert.deepStrictEqual(Array.from(win.Kapa.q[0]), ['open', { query: 'retries', submit: true }]);
    appended[0].onload();
    assert.strictEqual(await result, true);
  });

  it('reports a failed load, drops the queued open, and lets a later call retry', async () => {
    const { win, appended } = fakeWindow();
    const result = openKapa(undefined, win);
    appended[0].onerror();
    assert.strictEqual(await result, false);
    assert.strictEqual(appended[0].removed, true);
    assert.strictEqual(win.Kapa.q.length, 0);
    loadKapa(win);
    assert.strictEqual(appended.length, 2);
  });

  it('leaves a loaded widget in place instead of stubbing over it', () => {
    const real = () => {};
    const win = { Kapa: real };
    preinitKapa(win);
    assert.strictEqual(win.Kapa, real);
  });

  it('does nothing during server rendering', async () => {
    assert.strictEqual(await loadKapa(undefined), false);
  });
});
