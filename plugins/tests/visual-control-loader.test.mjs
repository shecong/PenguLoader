import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

// Exercise the production loader with native/LCU boundaries mocked, including
// the exact entry format emitted by std::filesystem on Windows.
const built = await build({
  absWorkingDir: fileURLToPath(new URL('../', import.meta.url)),
  entryPoints: ['src/preload/loader.ts'], bundle: true, write: false, format: 'iife',
  plugins: [{ name: 'loader-boundaries', setup(builder) {
    builder.onResolve({ filter: /^\.\/rcp$|^\.\/api\/native$/ }, args => ({ path: args.path, namespace: 'test' }));
    builder.onLoad({ filter: /.*/, namespace: 'test' }, args => ({ contents: args.path.endsWith('rcp')
      ? 'export const rcp = window.testRcp; export const socket = window.testSocket;'
      : 'export const native = window.testNative;' }));
    builder.onLoad({ filter: /loader\.ts$/ }, async args => ({
      contents: (await fs.readFile(args.path, 'utf8')).replace('await import(url)', 'await window.testImport(url)'), loader: 'ts'
    }));
  }}]
});

for (const entry of ['lol-game-assistant-visuals/index.js', 'lol-game-assistant-visuals\\index.js']) {
  test(`injects working visual control for ${entry}`, async () => {
    let context, ready, imported, report;
    const events = [];
    const window = {
      Pengu: { plugins: [entry] }, testSocket: {},
      testRcp: { preInit: (_, callback) => { ready = callback; } },
      testNative: { ReadAssistantVisualConfig: () => '{"revision":"live"}', WriteAssistantVisualStatus: value => { report = value; return true; } },
      testImport: async url => { imported = url; return { init: value => { context = value; }, load: () => {} }; },
      addEventListener: (...args) => events.push(args)
    };
    vm.runInNewContext(built.outputFiles[0].text, { window, console });
    await ready();
    assert.equal(imported, 'https://plugins/lol-game-assistant-visuals/index.js');
    assert.equal(context.meta.name, 'lol-game-assistant-visuals');
    assert.equal(context.visualControl.readConfig(), '{"revision":"live"}');
    assert.equal(context.visualControl.reportStatus('{"active":true}'), true);
    assert.equal(report, '{"active":true}');
    assert.equal(events[0][0], 'load');
  });
}
