import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import ts from 'typescript';
const source = await readFile(
  new URL('../src/lib/customer-progress.ts', import.meta.url),
  'utf8',
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const helpers = await import(
  'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64')
);
const checks = [];
function check(name, fn) {
  fn();
  checks.push(name);
}
check('Normalizes local and international Nigerian numbers', () => {
  assert.equal(helpers.normalizePhone('080 1234 5678'), '2348012345678');
  assert.equal(helpers.normalizePhone('+234 (801) 234-5678'), '2348012345678');
});
check('Rejects malformed numbers and URL injection', () => {
  for (const phone of [
    '1234',
    'javascript:alert(1)',
    '2348012345678?text=unsafe',
    '+12025550123',
  ])
    assert.equal(helpers.normalizePhone(phone), null);
  assert.throws(() => helpers.contactUrl('call', 'not a phone'));
});
check('Call uses a normalized tel scheme', () =>
  assert.equal(helpers.contactUrl('call', '08012345678'), 'tel:+2348012345678'),
);
check('WhatsApp encodes customer text safely', () =>
  assert.equal(
    helpers.contactUrl('whatsapp', '08012345678', 'Hello & welcome?'),
    'https://wa.me/2348012345678?text=Hello%20%26%20welcome%3F',
  ),
);
check('Reminders handle past, future, missing and invalid dates', () => {
  const now = new Date('2026-11-12T12:00:00Z');
  assert.equal(helpers.isFollowUpDue('2026-11-11', now), true);
  for (const date of [null, 'invalid', '2026-11-13'])
    assert.equal(helpers.isFollowUpDue(date, now), false);
});
check(
  'Registered customers do not receive signup links in follow-up text',
  () => {
    const customer = { name: 'Ada Okafor', progress: { registered: true } };
    assert.ok(
      !helpers
        .followUpMessage(customer, 'private-invite')
        .includes('private-invite'),
    );
  },
);
await writeFile(
  new URL(
    '../../.codex-preview/agent-mobile-ui/helper-tests.json',
    import.meta.url,
  ),
  JSON.stringify({ passed: checks.length, checks }, null, 2),
);
console.log(checks.length + ' customer helper checks passed.');
