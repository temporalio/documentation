// A/B experiments on docs.temporal.io. See readme/EXPERIMENTS.md.
//
// One registry drives every part of an experiment:
// - middleware.js assigns each new visitor a variant and stores it in a
//   first-party cookie (experimentCookies below).
// - docusaurus.config.js injects headScript() as a synchronous inline <head>
//   script. It copies the cookie onto <html> as a data attribute before the
//   body is parsed, so CSS keyed off that attribute applies at first paint.
// - src/client/experiments.js sends an Amplitude `$exposure` event when the
//   reader first sees the element named by exposureSelector.
//
// The cookie holds only the variant name, never a visitor identifier.
//
// CommonJS so that docusaurus.config.js, middleware.js, the client bundle,
// and node --test can all load it.

const NAME_PREFIX = 'docs-exp-';
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 90;

/**
 * @typedef {object} Experiment
 * @property {string} key Lowercase letters, digits, and hyphens. The cookie,
 *   query parameter, <html> data attribute, and Amplitude flag key are all
 *   `docs-exp-<key>`.
 * @property {string} description
 * @property {boolean} enabled When false, no one is assigned and middleware
 *   removes existing cookies on the reader's next full page load.
 * @property {{name: string, weight: number}[]} variants The first is control.
 * @property {string} exposureSelector CSS selector for the element whose first
 *   appearance in the viewport counts as exposure.
 */

/** @type {Experiment[]} */
const EXPERIMENTS = [
  {
    key: 'sidebar-concepts',
    description: 'Label of the Encyclopedia sidebar category: "Encyclopedia" (control) or "Concepts".',
    enabled: true,
    variants: [
      { name: 'encyclopedia', weight: 50 },
      { name: 'concepts', weight: 50 },
    ],
    exposureSelector: '.docs-exp-sidebar-concepts > .menu__list-item-collapsible > .menu__link',
  },
];

const KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
for (const experiment of EXPERIMENTS) {
  if (!KEY_PATTERN.test(experiment.key)) throw new Error(`Invalid experiment key: ${experiment.key}`);
  for (const variant of experiment.variants) {
    if (!KEY_PATTERN.test(variant.name)) throw new Error(`Invalid variant name: ${variant.name}`);
  }
}

function experimentName(experiment) {
  return NAME_PREFIX + experiment.key;
}

function activeExperiments(experiments = EXPERIMENTS) {
  return experiments.filter((experiment) => experiment.enabled);
}

function variantNames(experiment) {
  return experiment.variants.map((variant) => variant.name);
}

function pickVariant(experiment, random = Math.random) {
  const total = experiment.variants.reduce((sum, variant) => sum + variant.weight, 0);
  let point = random() * total;
  for (const variant of experiment.variants) {
    point -= variant.weight;
    if (point < 0) return variant.name;
  }
  return experiment.variants[experiment.variants.length - 1].name;
}

function parseCookies(header) {
  const cookies = {};
  for (const part of (header || '').split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    if (name && !(name in cookies)) cookies[name] = part.slice(index + 1).trim();
  }
  return cookies;
}

function serializeCookie(name, value, maxAge) {
  return `${name}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax; Secure`;
}

// Crawlers, link unfurlers, agents, and performance tools get no assignment,
// so they always see control and never enter the results.
const BOT_PATTERN =
  /bot|crawl|spider|slurp|archiver|facebookexternalhit|embedly|preview|headless|lighthouse|pagespeed|chatgpt-user|claude-user|perplexity|curl|wget|python|httpclient|axios|node-fetch|go-http-client|java\//i;

function isBot(userAgent) {
  return !userAgent || BOT_PATTERN.test(userAgent);
}

/**
 * The Set-Cookie values middleware adds to an HTML response.
 *
 * - A valid `?docs-exp-<key>=<variant>` query parameter wins, so anyone can
 *   force a variant for testing.
 * - A valid existing cookie is kept as it is.
 * - Otherwise a visitor who isn't a bot gets a weighted random variant.
 * - A `docs-exp-` cookie for an experiment that's no longer enabled is removed.
 */
function experimentCookies({ cookieHeader, url, userAgent, random = Math.random, experiments = EXPERIMENTS }) {
  const cookies = parseCookies(cookieHeader);
  const params = new URL(url).searchParams;
  const setCookies = [];
  const active = new Set();

  for (const experiment of activeExperiments(experiments)) {
    const name = experimentName(experiment);
    const names = variantNames(experiment);
    active.add(name);

    const forced = params.get(name);
    if (forced && names.includes(forced)) {
      if (cookies[name] !== forced) setCookies.push(serializeCookie(name, forced, COOKIE_MAX_AGE_SECONDS));
      continue;
    }
    if (names.includes(cookies[name])) continue;
    if (isBot(userAgent)) continue;
    setCookies.push(serializeCookie(name, pickVariant(experiment, random), COOKIE_MAX_AGE_SECONDS));
  }

  for (const name of Object.keys(cookies)) {
    if (name.startsWith(NAME_PREFIX) && !active.has(name)) setCookies.push(serializeCookie(name, '', 0));
  }

  return setCookies;
}

// Runs in the browser as a synchronous inline <head> script, so it is plain
// ES5 and has no dependencies. `experiments` maps each cookie name to its
// variant names. A query parameter also writes the cookie so a forced variant
// sticks under `yarn start`, where middleware doesn't run.
//
// The production HTML minifier merges adjacent inline scripts, so this shares
// a <script> element with the Google consent bootstrap. It must never throw:
// an exception here would stop GTM from loading.
/* eslint-disable no-var */
function applyAssignments(experiments, maxAge) {
  try {
    var root = document.documentElement;
    var params = window.URLSearchParams ? new URLSearchParams(window.location.search) : null;
    for (var name in experiments) {
      if (!Object.prototype.hasOwnProperty.call(experiments, name)) continue;
      var variants = experiments[name];
      var variant = params && params.get(name);
      if (variant && variants.indexOf(variant) !== -1) {
        document.cookie = name + '=' + variant + '; Path=/; Max-Age=' + maxAge + '; SameSite=Lax';
      } else {
        var match = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
        variant = match ? match[1] : null;
      }
      if (variant && variants.indexOf(variant) !== -1) root.setAttribute('data-' + name, variant);
    }
  } catch (e) {
    // Cookies blocked or an unexpected browser: the reader sees control.
  }
}
/* eslint-enable no-var */

function headScript(experiments = EXPERIMENTS) {
  const config = {};
  for (const experiment of activeExperiments(experiments)) {
    config[experimentName(experiment)] = variantNames(experiment);
  }
  return `(${applyAssignments.toString()})(${JSON.stringify(config)}, ${COOKIE_MAX_AGE_SECONDS});`;
}

module.exports = {
  EXPERIMENTS,
  NAME_PREFIX,
  activeExperiments,
  experimentCookies,
  experimentName,
  headScript,
  isBot,
  parseCookies,
  pickVariant,
};
