import { usePluginData } from '@docusaurus/useGlobalData';

// ⚠️ LLM MARKDOWN PIPELINE: scripts/component-handlers/cloud-region-count.mjs
// writes the same count into the .md output. Both read it from
// plugins/cloud-region-counts, so change the counting there.

export default function CloudRegionCount({ provider }) {
  const data = usePluginData('cloud-region-counts');
  const count = data?.counts?.[provider];

  return count ?? 0;
}
