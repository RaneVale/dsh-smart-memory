/**
 * dsh Smart Memory (dsh-smart-memory) V1.0.0 — acceptance smoke tests.
 * Covers bundle contract, 15 default-ON feature switches, unified switch
 * projection, memory tool extensions, security guards, and client bundle.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { DEFAULTS, FEATURE_KEYS, effectiveRuntime, name, resolveConfig, validateRuntimePatch } from '../lib/index.js';
import { checkSensitive } from '../lib/memory-extra.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

describe('dsh Smart Memory V1.0.0 acceptance', () => {
  it('declares the bundle contract, version, client bundle and rebranded identifiers', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    assert.equal(pkg.name, 'dsh-smart-memory');
    assert.equal(pkg.version, '1.0.0');
    assert.equal(pkg.displayName, 'dsh Smart Memory');
    assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml');
    assert.equal(pkg.dsh.client.platform, 'web');
    assert.equal(pkg.dependencies, undefined);
    assert.match(pkg.engines.dsh, /0\.3\.0-rc\.1/);
    assert.equal(name, 'dsh-smart-memory');

    const patch = readFileSync(join(ROOT, pkg.dsh.bundle.patch), 'utf8');
    assert.match(patch, /id:\s*dsh-smart-memory/);
    assert.match(patch, /name:\s*'dsh-smart-memory'/);

    const client = readFileSync(join(ROOT, 'lib/client.js'), 'utf8');
    assert.match(client, /window\.__ModuleLoader__\.load\(\{ id: "dsh-smart-memory"/);
    assert.match(client, /panel\.config\.features\.fiveTrackMemory/);
    assert.match(client, /scratch-hub/);

    const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
    assert.ok(readme.startsWith('# dsh Smart Memory'));
    assert.match(readme, /V1\.0\.0/);
    assert.doesNotMatch(readme, /@escapekarma49/);
  });

  it('enables all 15 features by default and maps unified switches immediately', () => {
    assert.equal(FEATURE_KEYS.length, 15);
    for (const key of FEATURE_KEYS) assert.equal(DEFAULTS.features[key], true, `${key} must default ON`);
    assert.equal(DEFAULTS.reviewInterval, 10);
    assert.equal(DEFAULTS.keyBranchFilter, true);
    assert.equal(DEFAULTS.coiEnabled, true);
    assert.equal(DEFAULTS.syncEnabled, true);
    assert.equal(DEFAULTS.sessionSearchEnabled, true);
    assert.equal(DEFAULTS.advisorEnabled, true);
    assert.equal(DEFAULTS.canvasEnabled, true);
    assert.equal(DEFAULTS.bookmarkEnabled, true);
    assert.equal(DEFAULTS.promptsEnabled, true);
    assert.equal(DEFAULTS.broadcastEnabled, true);

    const base = { ...DEFAULTS };
    assert.equal(effectiveRuntime(base).coiEnabled, true);
    const off = effectiveRuntime({ ...base, features: { ...base.features, coiDispatch: false, sessionAdvisor: false } });
    assert.equal(off.coiEnabled, false);
    assert.equal(off.advisorEnabled, false);
    assert.equal(off.syncEnabled, true);

    validateRuntimePatch('features', { coiDispatch: false });
    assert.throws(() => validateRuntimePatch('features', { unknownFeature: false }));
    assert.throws(() => validateRuntimePatch('features', { coiDispatch: 'false' }));
    const tmp = mkdtempSync(join(tmpdir(), 'dsh-smart-memory-cfg-'));
    try {
      const cfg = resolveConfig({ memoryDir: tmp });
      assert.equal(cfg.features.fiveTrackMemory, true);
      assert.equal(cfg.memoryDir, tmp);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('blocks sensitive writes by default and allows only with force: true', () => {
    for (const sample of ['password=123', 'api_key: xyz', 'my token', 'sk-abcdef', 'BEGIN PRIVATE KEY', 'my secret']) {
      assert.ok(checkSensitive(sample), `should block: ${sample}`);
    }
    assert.equal(checkSensitive('用户偏好使用简体中文沟通'), null);
  });

  it('declares auth: required on all HTTP routes and guards same-origin', () => {
    const files = [
      'lib/api.js', 'lib/coi/api.js', 'lib/coi/broadcast-api.js', 'lib/advisor/api.js',
      'lib/bookmarks.js', 'lib/canvas.js',
    ];
    for (const rel of files) {
      const src = readFileSync(join(ROOT, rel), 'utf8');
      assert.match(src, /auth:\s*'required'/, `${rel} must declare auth: 'required'`);
    }
    const guard = readFileSync(join(ROOT, 'lib/http-guard.js'), 'utf8');
    assert.match(guard, /Sec-Fetch-Site/);
    assert.match(guard, /isTrustedHost/);
  });

  it('ships memory tool actions required by the acceptance criteria', () => {
    const src = readFileSync(join(ROOT, 'lib/index.js'), 'utf8');
    for (const action of ['add', 'replace', 'remove', 'list', 'expand', 'merge', 'refresh', 'export', 'import', 'archive', 'unarchive', 'recall']) {
      assert.match(src, new RegExp(`'${action}'`), `missing action ${action}`);
    }
    assert.match(src, /markSuperseded/);
    assert.match(src, /includeArchived/);
    assert.match(src, /checkSensitive\(/);
    assert.match(src, /force === true/);
    assert.ok(existsSync(join(ROOT, 'lib/memory-extra.js')));
    assert.ok(existsSync(join(ROOT, 'src/client/ScratchView.tsx')));
  });
});
