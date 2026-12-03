import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';

const root = new URL('../', import.meta.url);
const source = await readFile(new URL('src/lib/clipboard.ts', root), 'utf8');
const compile = (text) => ts.transpileModule(text, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
function evaluate(text, require) {
  const module = { exports: {} };
  vm.runInNewContext(compile(text), { module, exports: module.exports, require });
  return module.exports;
}
function runtime({ platform = 'android', native = null, sdk = {}, probeThrows = false, loadThrows = false } = {}) {
  const calls = { loads: 0, probes: 0 };
  const require = (name) => {
    if (name === 'react-native') return { Platform: { OS: platform } };
    if (name === 'expo') return { requireOptionalNativeModule(moduleName) {
      assert.equal(moduleName, 'ExpoClipboard'); calls.probes++;
      if (probeThrows) throw new Error('Native registry unavailable');
      return native;
    } };
    if (name === 'expo-clipboard') {
      calls.loads++;
      if (loadThrows) throw new Error("Cannot find native module 'ExpoClipboard'");
      return sdk;
    }
    throw new Error('Unexpected dependency: ' + name);
  };
  return { helper: evaluate(source, require), calls };
}
const checks = [];
async function check(name, fn) { await fn(); checks.push(name); }

await check('Loading the helper never imports or probes Clipboard', () => {
  const { calls } = runtime({ loadThrows: true });
  assert.equal(calls.loads, 0); assert.equal(calls.probes, 0);
});
await check('Missing Android native module returns fallbacks without importing the throwing SDK', async () => {
  const { helper, calls } = runtime({ loadThrows: true });
  assert.equal(await helper.copyText('invitation'), false);
  assert.equal(await helper.readClipboardText(), null);
  assert.equal(calls.loads, 0);
});
await check('Missing iOS native module is also optional', async () => {
  const { helper, calls } = runtime({ platform: 'ios', loadThrows: true });
  assert.equal(await helper.copyText('invitation'), false); assert.equal(calls.loads, 0);
});
await check('Installed native module copies the exact text and reads only on request', async () => {
  const writes = []; let reads = 0;
  const { helper } = runtime({ native: {}, sdk: {
    setStringAsync: async (value) => { writes.push(value); return true; },
    getStringAsync: async () => { reads++; return '123456'; },
  } });
  assert.equal(reads, 0); assert.equal(await helper.copyText('https://example.test/invite'), true);
  assert.deepEqual(writes, ['https://example.test/invite']); assert.equal(reads, 0);
  assert.equal(await helper.readClipboardText(), '123456'); assert.equal(reads, 1);
});
await check('Browser Clipboard works without probing for an Android/iOS module', async () => {
  const { helper, calls } = runtime({ platform: 'web', probeThrows: true, sdk: {
    setStringAsync: async () => true, getStringAsync: async () => 'web code',
  } });
  assert.equal(await helper.copyText('link'), true); assert.equal(await helper.readClipboardText(), 'web code');
  assert.equal(calls.probes, 0);
});
await check('A browser permission denial does not report success', async () => {
  const { helper } = runtime({ platform: 'web', sdk: { setStringAsync: async () => false } });
  assert.equal(await helper.copyText('link'), false);
});
await check('Copy/read errors are handled without an unhandled rejection', async () => {
  const fail = async () => { throw new Error('Permission denied'); };
  const { helper } = runtime({ native: {}, sdk: { setStringAsync: fail, getStringAsync: fail } });
  assert.equal(await helper.copyText('link'), false); assert.equal(await helper.readClipboardText(), null);
});
await check('Unexpected native registry or SDK load errors remain optional', async () => {
  assert.equal(await runtime({ probeThrows: true }).helper.copyText('link'), false);
  assert.equal(await runtime({ native: {}, loadThrows: true }).helper.readClipboardText(), null);
});
await check('Empty clipboard text remains distinguishable from an unavailable clipboard', async () => {
  assert.equal(await runtime({ native: {}, sdk: { getStringAsync: async () => '' } }).helper.readClipboardText(), '');
});
for (const route of ['app/(agent)/onboard-user.tsx', 'app/(auth)/login.tsx', 'app/(agent)/referrals.tsx']) {
  await check(`${route} loads its default component without ExpoClipboard`, async () => {
    const { helper, calls } = runtime({ loadThrows: true });
    const text = await readFile(new URL(route, root), 'utf8');
    const exports = evaluate(text, (name) => {
      if (name === 'expo-clipboard') throw new Error("Cannot find native module 'ExpoClipboard'");
      if (name.endsWith('/clipboard')) return helper;
      if (name === 'react-native') return { StyleSheet: { create: (styles) => styles, absoluteFillObject: {} }, Platform: { OS: 'android' } };
      if (name.endsWith('/theme')) return { Colors: {}, Spacing: {}, Radius: {}, FontSize: {}, FontWeight: {}, Shadow: {} };
      return {};
    });
    assert.equal(typeof exports.default, 'function'); assert.equal(calls.loads, 0); assert.equal(calls.probes, 0);
  });
}
const output = new URL('../.codex-preview/agent-clipboard-2026-11-14/', root);
await mkdir(output, { recursive: true });
await writeFile(new URL('regression-results.json', output), JSON.stringify({ passed: checks.length, checks }, null, 2));
console.log(`${checks.length} Clipboard and route-loading checks passed.`);
