const { header } = require('../_log');
const { logEvent, runningSandbox, sendJson } = require('../_pattern-runner-core');
const { parseResultLine, readCookie, splitLines, sseEvent, verifyToken } = require('../_pattern-runner-lib');

// Streams the visitor's run as server-sent events:
// - `log`: { stream: "stdout" | "stderr", line }
// - `result`: { status, expected, workflowId }, once the Workflow finishes
// - `end`: { reason }, then the stream closes
// Each connection replays the output from the start, so a reconnect shows the
// whole run again.
module.exports = async (request, response) => {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    sendJson(response, 405, { error: 'Use GET.' });
    return;
  }
  const secret = process.env.PATTERN_RUNNER_SECRET;
  const token = secret && verifyToken(readCookie(header(request, 'cookie')), secret);
  if (!token) {
    sendJson(response, 401, { error: 'No live run for this visitor.' });
    return;
  }

  let sandbox;
  try {
    sandbox = await runningSandbox(token.sandbox);
  } catch (error) {
    console.error(`pattern-runner: stream lookup failed: ${error.message}`);
    sendJson(response, 502, { error: 'Could not reach the sandbox.' });
    return;
  }

  response.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-store, no-transform',
    'X-Robots-Tag': 'noindex, nofollow',
    Connection: 'keep-alive',
  });
  const end = (reason) => {
    response.write(sseEvent('end', { reason }));
    response.end();
  };
  if (!sandbox) {
    end('stopped');
    return;
  }

  const abort = new AbortController();
  request.on('close', () => abort.abort());
  const buffers = { stdout: '', stderr: '' };
  const started = Date.now();
  try {
    const command = await sandbox.getCommand(token.cmd, { signal: abort.signal });
    for await (const log of command.logs({ signal: abort.signal })) {
      const stream = log.stream === 'stderr' ? 'stderr' : 'stdout';
      const { lines, rest } = splitLines(buffers[stream], log.data);
      buffers[stream] = rest;
      for (const line of lines) {
        const result = parseResultLine(line);
        if (result) {
          response.write(sseEvent('result', result));
          logEvent('run_completed', {
            run: token.run,
            pattern: token.pattern,
            language: token.language,
            status: result.status,
            expected: result.expected,
            ms: Date.now() - started,
          });
          end('finished');
          return;
        }
        response.write(sseEvent('log', { stream, line }));
      }
    }
    end('exited');
  } catch (error) {
    if (abort.signal.aborted) return;
    console.error(`pattern-runner: stream failed: ${error.message}`);
    end('error');
  }
};
