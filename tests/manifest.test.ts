import { expect, test } from 'bun:test';

test('the discovery entry preserves the demo run API', async () => {
 const entry = await import('@absolutejs/demo/manifest');
 expect(entry.manifest.contract).toBe(2);
 expect(entry.manifest.identity.name).toBe('@absolutejs/demo');
 expect(typeof entry.createDemoManifest).toBe('function');
});
