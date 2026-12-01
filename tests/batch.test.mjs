import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.resolve(here, '..', 'bin', 'weapp.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'weapp-batch-'));

function run(args) {
  const env = { ...process.env };
  delete env.WEAPP_PORT;
  delete env.WEAPP_PROJECT;
  delete env.WEAPP_CLI;
  const result = spawnSync(process.execPath, [CLI, ...args], {
    cwd: tmp,
    env,
    encoding: 'utf8',
    timeout: 20000,
    maxBuffer: 10 * 1024 * 1024,
  });
  let json = null;
  try {
    json = JSON.parse(result.stdout);
  } catch {
    json = null;
  }
  return { status: result.status, stdout: result.stdout, stderr: result.stderr, json };
}

function spec(name, value) {
  const file = path.join(tmp, name);
  fs.writeFileSync(file, JSON.stringify(value));
  return '@' + file;
}

test('batch requires a spec file', () => {
  const r = run(['batch']);
  assert.equal(r.status, 4);
  assert.equal(r.json.error.code, 'missing-arg');
});

test('batch validates the spec before connecting', () => {
  const empty = run(['batch', '--spec', spec('empty.json', { steps: [] })]);
  assert.equal(empty.status, 4);
  assert.equal(empty.json.error.code, 'bad-spec');
  assert.match(empty.json.error.message, /non-empty/);

  const notObject = run(['batch', '--spec', spec('scalar.json', [1, 2])]);
  assert.equal(notObject.status, 4);
  assert.equal(notObject.json.error.code, 'bad-spec');

  const unknownField = run(['batch', '--spec', spec('extra.json', { steps: [{ command: 'page', bogus: 1 }] })]);
  assert.equal(unknownField.status, 4);
  assert.match(unknownField.json.error.message, /unknown fields/);

  const badBool = run(['batch', '--spec', spec('bool.json', { steps: [{ command: 'page' }], continueOnError: 'yes' })]);
  assert.equal(badBool.status, 4);
  assert.match(badBool.json.error.message, /continueOnError/);
});

test('batch rejects session and lifecycle commands', () => {
  for (const command of ['up', 'run', 'lock', 'help', 'batch', 'doctor']) {
    const r = run(['batch', '--spec', spec('denied-' + command + '.json', { steps: [{ command }] })]);
    assert.equal(r.status, 4, command);
    assert.equal(r.json.error.code, 'bad-spec', command);
    assert.match(r.json.error.message, /cannot run inside batch/, command);
  }
});

test('batch rejects reserved plumbing and non-string arguments', () => {
  const reserved = run(['batch', '--spec', spec('reserved.json', { steps: [{ command: 'page', flags: { __session: 1 } }] })]);
  assert.equal(reserved.status, 4);
  assert.match(reserved.json.error.message, /reserved/);

  const args = run(['batch', '--spec', spec('args.json', { steps: [{ command: 'page', args: [1] }] })]);
  assert.equal(args.status, 4);
  assert.match(args.json.error.message, /array of strings/);

  const flagType = run(['batch', '--spec', spec('flagtype.json', { steps: [{ command: 'page', flags: { out: {} } }] })]);
  assert.equal(flagType.status, 4);
  assert.match(flagType.json.error.message, /string or a finite number/);

  const unknownFlag = run(['batch', '--spec', spec('unknownflag.json', { steps: [{ command: 'tap', args: ['view'], flags: { strcit: true } }] })]);
  assert.equal(unknownFlag.status, 4);
  assert.match(unknownFlag.json.error.message, /not a known flag/);

  const badBoolean = run(['batch', '--spec', spec('badbool2.json', { steps: [{ command: 'tap', args: ['view'], flags: { strict: 'yes' } }] })]);
  assert.equal(badBoolean.status, 4);
  assert.match(badBoolean.json.error.message, /must be a boolean/);
});

after(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});