import { expect, test } from "bun:test";
import { mkdtemp, rm, unlink } from "node:fs/promises";
import { createElevenLabsVoiceover, withRenderCache } from "../src/voiceover";

for (const provider of ["elevenlabs", "wrapper"]) {
	test(
		provider + " re-renders missing audio but reuses intact audio",
		async () => {
			const cacheDir = await mkdtemp("/tmp/demo-cache-");
			let renders = 0;
			try {
				const voice =
					provider === "elevenlabs"
						? createElevenLabsVoiceover({
								apiKey: "fixture",
								cacheDir,
								outputDir: cacheDir,
								fetchImpl: (async () =>
									new Response(
										String(++renders),
									)) as typeof fetch,
							})
						: withRenderCache(
								{
									async speak() {
										const path = cacheDir + "/original.raw";
										await Bun.write(
											path,
											String(++renders),
										);
										return {
											id: "fixture",
											kind: "voiceover",
											path,
										};
									},
								},
								{ cacheDir },
							);
				const input = { text: "cache test" };
				const first = await voice.speak(input);
				if (!first?.path) throw new Error("Missing audio");
				expect(await voice.speak(input)).toEqual(first);
				expect(renders).toBe(1);
				await unlink(first.path);
				const next = await voice.speak(input);
				expect(renders).toBe(2);
				if (!next?.path) throw new Error("Missing replacement");
				expect(await Bun.file(next.path).text()).toBe("2");
			} finally {
				await rm(cacheDir, { recursive: true, force: true });
			}
		},
	);
}
