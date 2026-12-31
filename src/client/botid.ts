import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import { initBotId } from 'botid/client/core';

// Vercel BotID adds a bot-classification header to the page feedback widget's
// POST to /api/feedback and to the live pattern runner's launch POST, which
// checkBotId() reads there. Agents send feedback GET or POST without it, and
// that endpoint only checks widget submissions. See readme/FEEDBACK.md and
// readme/PATTERN-RUNNER.md.
//
// Vercel serves BotID's challenge script, so a local `yarn start` or
// `yarn serve` would get an HTML page back and the widget's POST would wait on
// it. checkBotId() skips the check outside production anyway.
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

if (ExecutionEnvironment.canUseDOM && !LOCAL_HOSTS.includes(window.location.hostname)) {
  initBotId({
    protect: [
      { path: '/api/feedback', method: 'POST' },
      { path: '/api/pattern-runner/launch', method: 'POST' },
    ],
  });
}
