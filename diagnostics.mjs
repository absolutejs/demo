// Inspect visible calls only. Never launch a driver or expose narration and keys.
const targets = ["@absolutejs/demo", "@absolutejs/demo/voiceover"].flatMap(
	(from) =>
		[
			"createDeepgramAuraVoiceover",
			"createElevenLabsVoiceover",
			"createVoiceTTSVoiceover",
			"withRenderCache",
		].map((name) => ({ name, from, methods: ["speak"] })),
);
targets.push({
	from: "@absolutejs/demo",
	name: "createDemoRunner",
	methods: ["run"],
});

function inspectDemo(r, { absent, unknown }) {
	const { get, call, errors, warnings, pending, prod } = r;
	function choice(key, values) {
		const value = get(key);
		if (value === unknown) pending.add(key);
		else if (value !== absent && !values.includes(value))
			errors.add("Choose a supported " + key);
	}
	if (call.method === "speak") {
		if (!r.object("$self")) return;
		r.text("text");
		r.optionalText("voice");
		choice("emotion", ["neutral", "calm", "confident", "excited"]);
		return;
	}
	if (call.method === "run") {
		if (!r.object("$self")) return;
		r.text("id");
		if (!call.isArray("steps")) {
			if (get("steps") === unknown && !call.objectLiteral("steps"))
				pending.add("steps");
			else errors.add("Supply an array of steps");
		}
		return;
	}
	if (call.name === "createDemoRunner") {
		if (get("$self") === absent || !r.object("$self")) return;
		choice("annotationFailure", ["throw", "continue"]);
		choice("voiceoverPlayback", ["continue", "wait-for-duration"]);
		r.callback("onEvent", true);
		r.callback("idFactory", true);
		for (const [driver, ...hooks] of [
			["voiceover", "speak"],
			["browser", "goto", "click", "fill", "press", "waitFor"],
			["recorder", "start", "stop"],
			["annotations", "show"],
			["auth", "signIn"],
			["desktop", "open", "focus", "hotkey", "typeText"],
		]) {
			if (get(driver) !== absent) r.methods(driver, ...hooks);
		}
		if (
			get("voiceoverPlayback") === "wait-for-duration" &&
			get("voiceover") === absent
		)
			warnings.add("Configure voiceover to wait for narration");
		return;
	}
	if (call.name === "withRenderCache") {
		if (r.object("$self")) r.callback("speak");
		const dir = call.argumentLiteral(1, "cacheDir");
		if (dir === unknown) pending.add("cacheDir");
		else if (typeof dir !== "string" || !dir.trim())
			errors.add("Supply cacheDir in the second argument");
		r.secondCallback("keyFor");
		if (
			prod &&
			call.argumentLiteral(1, "salt") === absent &&
			call.argumentLiteral(1, "keyFor") === absent
		)
			warnings.add("Use salt or keyFor to distinguish render settings");
		return;
	}
	r.text("outputDir");
	r.optionalText("filePrefix");
	if (call.name === "createVoiceTTSVoiceover") {
		r.methods("tts", "open");
		r.optionalText("sessionId");
		if (get("openOptions") !== absent) r.object("openOptions");
		return;
	}
	r.text("apiKey");
	if (prod && typeof get("apiKey") === "string")
		warnings.add("Load apiKey from a secret at runtime");
	r.endpoint("baseUrl");
	if (typeof get("baseUrl") === "string" && /[?#]/.test(get("baseUrl")))
		errors.add(
			"Remove query and fragment from baseUrl before appending the speech path",
		);
	if (call.name === "createDeepgramAuraVoiceover") {
		r.optionalText("model");
		choice("sampleRateHz", [8000, 16000, 24000, 48000]);
		return;
	}
	for (const key of [
		"voiceId",
		"modelId",
		"languageCode",
		"outputFormat",
		"cacheDir",
	])
		r.optionalText(key);
	r.limit("seed", 0);
	choice("enableLogging", [true, false]);
	r.callback("fetchImpl", true);
	if (get("voiceSettings") !== absent && r.object("voiceSettings")) {
		choice("voiceSettings.useSpeakerBoost", [true, false]);
		for (const key of ["stability", "similarityBoost", "style", "speed"]) {
			const field = "voiceSettings." + key,
				v = get(field);
			if (v === unknown) pending.add(field);
			else if (
				v !== absent &&
				(!Number.isFinite(v) ||
					(key === "speed" ? v <= 0 : v < 0 || v > 1))
			)
				errors.add(
					"Use a positive speed and 0–1 controls for " + field,
				);
		}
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
