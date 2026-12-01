import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.resolve(here, '..', 'bin', 'weapp.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'weapp-help-'));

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
  let parseError = null;
  try {
    json = JSON.parse(result.stdout);
  } catch (err) {
    parseError = err.message;
  }
  return { status: result.status, stdout: result.stdout, stderr: result.stderr, json, parseError };
}

test('default help is compact, grouped and points at the skill', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.equal(r.parseError, null);
  assert.match(r.json.data.hint, /SKILL\.md/);
  assert.match(r.json.data.hint, /shot/);
  assert.ok(r.json.data.highlights.includes('shot'));
  assert.deepEqual(Object.keys(r.json.data.groups).slice(0, 4), ['session', 'nav', 'inspect', 'evidence']);
  // evidence commands must not be hidden at the end of a flat list
  assert.deepEqual(r.json.data.groups.evidence.commands, ['shot', 'probe', 'assert-nodes', 'ready']);
  assert.equal(r.json.data.topic, null);
  for (const [name, text] of Object.entries(r.json.data.commands)) {
    assert.equal(text.startsWith(name), true, name + ' must start with its command name');
  }
  assert.match(r.json.data.commands.input, /--clear/);
});

test('help --full swaps in the long descriptions', () => {
  const r = run(['help', '--full']);
  assert.equal(r.status, 0);
  assert.match(r.json.data.commands.eval, /--page/);
  assert.match(r.json.data.commands.up, /--wait-ready/);
  assert.match(r.json.data.commands.batch, /continueOnError/);
});

test('help --topic narrows to one group', () => {
  const r = run(['help', '--topic', 'evidence']);
  assert.equal(r.status, 0);
  assert.equal(r.json.data.topic, 'evidence');
  assert.deepEqual(Object.keys(r.json.data.groups), ['evidence']);
  assert.deepEqual(Object.keys(r.json.data.commands), ['shot', 'probe', 'assert-nodes', 'ready']);
});

test('unknown topics and conflicting listing flags are configuration errors', () => {
  const missing = run(['help', '--topic']);
  assert.equal(missing.status, 4);
  assert.equal(missing.json.error.code, 'missing-flag-value');

  const unknown = run(['help', '--topic', 'nope']);
  assert.equal(unknown.status, 4);
  assert.equal(unknown.json.error.code, 'bad-topic');
  assert.match(unknown.json.error.message, /evidence/);

  const conflict = run(['help', '--full', '--compact']);
  assert.equal(conflict.status, 4);
  assert.equal(conflict.json.error.code, 'conflicting-flags');
});

test('status is an alias for doctor', () => {
  const status = run(['status']);
  const doctor = run(['doctor']);
  assert.equal(status.json.cmd, 'status');
  assert.equal(doctor.json.cmd, 'doctor');
  // Same handler, so the reported environment must be identical.
  assert.equal(status.status, doctor.status);
  assert.equal(status.json.data.port.value, doctor.json.data.port.value);
  assert.deepEqual(status.json.data.project, doctor.json.data.project);
  assert.deepEqual(status.json.data.sources, doctor.json.data.sources);
});

after(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});