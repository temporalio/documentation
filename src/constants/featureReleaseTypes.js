// ⚠️ LLM MARKDOWN PIPELINE: also consumed by scripts/mdx-to-md.mjs for
// ReleaseNoteHeader label resolution. Keep in sync when adding feature mappings.
export const FEATURE_RELEASE_TYPES = {
  azure: "publicPreview",
  cloudCli: "publicPreview",
  standaloneNexusOperation: "publicPreview",
  workflowStreams: "publicPreview",
  serverlessWorkersLambda: "publicPreview",
  serverlessWorkersCloudRun: "publicPreview",
  serverlessWorkersHighAvailability: "publicPreview",
  externalStorage: "publicPreview",
  projects: "publicPreview",
  payloadEncryptionValidation: "prerelease",
};
