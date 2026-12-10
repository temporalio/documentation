// ⚠️ LLM MARKDOWN PIPELINE: also consumed by scripts/mdx-to-md.mjs for
// ReleaseNoteHeader label resolution. Keep in sync when adding feature mappings.
// Also read by plugins/release-updates ("Recent updates" on the /home-next
// prototype), which dates each feature by the commit that changed its stage,
// and by bin/report-callouts.js.
export const FEATURE_RELEASE_TYPES = {
  azure: "publicPreview",
  cloudCli: "publicPreview",
  standaloneNexusOperation: "publicPreview",
  workflowStreams: "publicPreview",
  serverlessWorkersLambda: "publicPreview",
  serverlessWorkersCloudRun: "publicPreview",
  externalStorage: "publicPreview",
  projects: "publicPreview",
  payloadEncryptionValidation: "prerelease",
};
