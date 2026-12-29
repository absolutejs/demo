// Static checks only. Never evaluate caller expressions or report option values.
const targets = [
  {
    name: "createDeepgramAuraVoiceover",
    from: "@absolutejs/demo/voiceover",
    fields: {
      apiKey: "string",
      outputDir: "string",
      model: "string",
      baseUrl: "string",
      sampleRateHz: "number",
      filePrefix: "string",
    },
  },
  {
    name: "createElevenLabsVoiceover",
    from: "@absolutejs/demo/voiceover",
    fields: {
      apiKey: "string",
      outputDir: "string",
      voiceId: "string",
      modelId: "string",
      outputFormat: "string",
      languageCode: "string",
      seed: "number",
      enableLogging: "boolean",
      baseUrl: "string",
      filePrefix: "string",
      cacheDir: "string",
    },
  },
  {
    name: "createVoiceTTSVoiceover",
    from: "@absolutejs/demo/voiceover",
    fields: { outputDir: "string", filePrefix: "string", sessionId: "string" },
  },
  {
    name: "createDeepgramAuraVoiceover",
    from: "@absolutejs/demo",
    fields: {
      apiKey: "string",
      outputDir: "string",
      model: "string",
      baseUrl: "string",
      sampleRateHz: "number",
      filePrefix: "string",
    },
  },
  {
    name: "createElevenLabsVoiceover",
    from: "@absolutejs/demo",
    fields: {
      apiKey: "string",
      outputDir: "string",
      voiceId: "string",
      modelId: "string",
      outputFormat: "string",
      languageCode: "string",
      seed: "number",
      enableLogging: "boolean",
      baseUrl: "string",
      filePrefix: "string",
      cacheDir: "string",
    },
  },
  {
    name: "createVoiceTTSVoiceover",
    from: "@absolutejs/demo",
    fields: { outputDir: "string", filePrefix: "string", sessionId: "string" },
  },
];
function inspectDemo(review, { absent, unknown }) {
  const { call, errors, pending } = review;
  const target = targets.find(
    (entry) => entry.name === call.name && entry.from === call.from,
  );
  for (const [key, kind] of Object.entries(target.fields)) {
    const field = call.argumentField?.(0, key);
    if (!field || field.literal === absent) {
      continue;
    }
    const { literal: value, callback } = field;
    if (value === unknown && callback === unknown) {
      pending.add(key);
      continue;
    }
    const valid = Array.isArray(kind)
      ? kind.includes(value)
      : kind === "function"
        ? callback === true
        : typeof value === kind;
    if (!valid) {
      errors.add(
        "Set " +
          key +
          " to " +
          (Array.isArray(kind) ? "one of " + kind.join(", ") : "a " + kind),
      );
      continue;
    }
    if (
      ["apiKey", "voiceId", "outputDir"].includes(key) &&
      !(value.trim().length > 0)
    )
      errors.add("Use nonblank text for " + key);
    if (
      ["sampleRateHz"].includes(key) &&
      !(Number.isSafeInteger(value) && value > 0)
    )
      errors.add("Use a positive integer for " + key);
  }
}
export default {
  contract: 1,
  check(context) {
    if (!context.reviewSource)
      return [
        {
          id: "source",
          label: "demo diagnostics",
          status: "skip",
          detail: "Use Doctor 0.147.0 or later for package source checks.",
        },
      ];
    return context.reviewSource(targets, inspectDemo);
  },
};
