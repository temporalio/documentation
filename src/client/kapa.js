import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import { loadKapa } from '../utils/kapa';

// The Kapa widget loads when a reader first uses Ask AI (src/utils/kapa.js),
// except in browsers that support WebMCP. There it also registers the
// search_temporal_knowledge_sources tool for the reader's AI agent, so it loads
// once the page is idle. Browsers without WebMCP don't load it until asked. See
// readme/WEBMCP.md.
function loadKapaForWebMcp() {
  const modelContext = document.modelContext ?? navigator.modelContext;
  if (!modelContext?.registerTool) return;
  const start = () => loadKapa();
  if ('requestIdleCallback' in window) window.requestIdleCallback(start, { timeout: 5000 });
  else window.setTimeout(start, 2000);
}

if (ExecutionEnvironment.canUseDOM) {
  loadKapaForWebMcp();
}
