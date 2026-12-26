/**
 * dsh Smart Memory Plus (dsh-smart-memory-plus) V1.1.0 — acceptance smoke tests.
 * Covers bundle contract, 15 default-ON feature switches, unified switch
 * projection, memory tool extensions, security guards, and client bundle.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { DEFAULTS, FEATURE_KEYS, apply, effectiveRuntime, name, resolveConfig, validateRuntimePatch } from '../lib/index.js';
import { checkSensitive } from '../lib/memory-extra.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

describe('dsh Smart Memory Plus V1.1.0 acceptance', () => {
  it('declares the bundle contract, version, client bundle and rebranded identifiers', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    assert.equal(pkg.name, 'dsh-smart-memory-plus');
    assert.equal(pkg.version, '1.1.0');
    assert.equal(pkg.displayName, 'dsh Smart Memory Plus');
    assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml');
    assert.equal(pkg.dsh.client.platform, 'web');
    assert.equal(pkg.dependencies, undefined);
    assert.match(pkg.engines.dsh, /0\.3\.0-rc\.1/);
    assert.equal(name, 'dsh-smart-memory-plus');

    const patch = readFileSync(join(ROOT, pkg.dsh.bundle.patch), 'utf8');
    assert.match(patch, /id:\s*dsh-smart-memory-plus/);
    assert.match(patch, /name:\s*'dsh-smart-memory-plus'/);

    const client = readFileSync(join(ROOT, 'lib/client.js'), 'utf8');
    assert.match(client, /window\.__ModuleLoader__\.load\(\{ id: "dsh-smart-memory-plus"/);
    assert.match(client, /panel\.config\.features\.fiveTrackMemory/);
    assert.match(client, /scratch-hub/);

    const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
    assert.ok(readme.startsWith('# dsh Smart Memory Plus'));
    assert.match(readme, /V1\.1\.0/);
    assert.doesNotMatch(readme, /@escapekarma49/);

    const market = JSON.parse(readFileSync(join(ROOT, 'market/index.json'), 'utf8'));
    assert.equal(market.plugins[0].name, 'dsh-smart-memory-plus');
    assert.equal(market.plugins[0].versions[0].version, '1.1.0');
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
    const tmp = mkdtempSync(join(tmpdir(), 'dsh-smart-memory-plus-cfg-'));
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

  it('turns modules off at boot when a unified switch is false (real apply)', (t) => {
    // Windows + non-ASCII workspace paths crash Node (0xC0000409) inside any
    // apply()-based suite; that is an environment quirk, not a plugin defect.
    if (!/^[\x20-\x7E]+$/.test(ROOT)) {
      t.skip('non-ASCII workspace path: apply()-based suites cannot run here')
      return
    }
    const state = { tools: [], routes: [], contexts: [] }
    const services = {
      tools: { register: (d) => { state.tools.push(d); return () => { const i = state.tools.indexOf(d); if (i >= 0) state.tools.splice(i, 1) } }, get: () => undefined },
      systemPrompt: { context: (d) => { state.contexts.push(d); return () => {} } },
      commands: { register: () => () => {} },
      webServer: { register: (r) => { state.routes.push(r); return () => {} } },
    }
    const ctx = {
      tools: services.tools, systemPrompt: services.systemPrompt, commands: services.commands, webServer: services.webServer,
      on: () => () => {},
      inject: (deps, cb) => (deps.every((d) => services[d] !== undefined) ? { dispose: cb(ctx) ?? (() => {}) } : { dispose: () => {} }),
      effect: (fn) => fn() ?? (() => {}),
      get: (k) => services[k] ?? (k === 'settings' ? { get: (ns) => (ns === 'locale' ? { preference: 'zh' } : undefined) } : undefined),
      logger: { warn: () => {}, info: () => {}, error: () => {} },
    }
    const dir = mkdtempSync(join(tmpdir(), 'dsh-smart-memory-plus-apply-'))
    try {
      const off = Object.fromEntries(FEATURE_KEYS.map((k) => [k, false]))
      apply(ctx, { memoryDir: dir, skillDir: join(dir, 'skills'), features: { ...DEFAULTS.features, ...off } })
      const tools = new Set(state.tools.map((x) => x.name))
      const routes = new Set(state.routes.map((r) => r.path))
      // Always-on baseline survives (de_session / de_notify / de_channel_send are
      // upstream modules outside the 15 unified switches); every switchable module is gone.
      assert.ok(tools.has('memory'), 'memory tool stays registered')
      for (const gone of ['de_coi_dispatch', 'de_broadcast', 'de_prompts', 'de_canvas', 'de_models', 'de_session_search', 'dtodo', 'skill_manage', 'memory_suggest']) {
        assert.equal(tools.has(gone), false, `${gone} must not be registered when its switch is off`)
      }
      // /api/advisor is mounted by the panel API regardless (upstream behaviour;
      // the reviewer runtime itself is skipped without the approval service).
      for (const gone of ['/smart-memory/api/coi', '/smart-memory/api/broadcast', '/smart-memory/api/canvas', '/smart-memory/api/bookmarks', '/smart-memory/api/prompts']) {
        assert.equal(routes.has(gone), false, `${gone} route must not be mounted when its switch is off`)
      }
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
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
