/**
 * dsh Smart Memory Plus (dsh-smart-memory-plus) V1.1.0
 * Extended memory operations on top of the reference MemoryStore/ArchiveStore:
 * sensitive-word write guard, merge/consolidate, recall, unarchive,
 * JSON export/import with backup, and injection snapshot refresh.
 * Node built-ins only; zero runtime dependencies.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

export const EXPORT_FORMAT = 'dsh-smart-memory-plus-export';
export const PLUGIN_VERSION = 'V1.1.0';

/** Default sensitive-word patterns rejected on add/replace unless force: true. */
export const SENSITIVE_PATTERNS = Object.freeze([
  /password/i,
  /passwd/i,
  /token/i,
  /api[_-]?key/i,
  /secret/i,
  /sk-/i,
  /BEGIN PRIVATE KEY/i,
]);

/** Return the matched pattern source, or null when clean. */
export function checkSensitive(text) {
  for (const pattern of SENSITIVE_PATTERNS) {
    if (pattern.test(String(text ?? ''))) return pattern.source;
  }
  return null;
}

function isInside(target, dir) {
  const rel = relative(dir, target);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

function atomicWriteJson(filePath, payload) {
  mkdirSync(dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  writeFileSync(tmp, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  renameSync(tmp, filePath);
}

function safeMdName(name) {
  return /^[A-Za-z0-9_-]+\.md$/.test(name) && basename(name) === name;
}

/** Merge multiple matched entries into one distilled conclusion; sources are preserved. */
export function mergeEntries({ store, target, matches, content, agent, force = false, summary = '' }) {
  const list = Array.isArray(matches) ? matches : [];
  if (list.length < 2) return { ok: false, message: 'merge 需要至少 2 个不同的 match 片段' };
  const seen = new Set();
  const picked = [];
  for (const match of list) {
    const key = String(match ?? '').trim();
    if (key === '' || seen.has(key)) continue;
    seen.add(key);
    const peek = store.peek(target, key, agent);
    if (!peek.ok) return peek;
    picked.push({ match: key, entry: peek.entry });
  }
  if (picked.length < 2) return { ok: false, message: 'merge 需要至少 2 条不同记忆' };

  const distilled = String(content ?? '').trim();
  if (distilled === '') return { ok: false, message: 'merge 需要精炼结论 content' };
  if (force !== true) {
    const hit = checkSensitive(distilled);
    if (hit !== null) {
      return { ok: false, message: `写入被敏感词拦截（命中 /${hit}/i）；确需写入请显式传 force: true`, blockedBy: hit };
    }
  }

  const sources = picked.map((item) => item.entry.slice(0, 60));
  const provenance = `[合并来源 ${sources.length} 条: ${sources.join(' | ')}]`;
  for (const item of picked) {
    const removed = store.remove(target, item.match, agent);
    if (!removed.ok) return removed;
  }
  const added = store.add(target, `${distilled}\n${provenance}`, agent, summary || undefined);
  if (!added.ok) return added;
  return { ok: true, target, mergedCount: picked.length, message: `已将 ${picked.length} 条记忆合并为 1 条精炼结论`, entry: added.entry ?? distilled };
}

/** Recall full entries by keyword from USER.md / MEMORY.md (optionally archived). */
export function recallEntries({ store, archive, query, includeArchived = false, limit = 20, agent, cwd }) {
  const needle = String(query ?? '').trim().toLowerCase();
  if (needle === '') return { ok: false, message: 'recall 需要关键词 query' };
  const hits = [];
  for (const target of ['user', 'memory']) {
    for (const text of store.query(target, agent)) {
      if (typeof text === 'string' && text.toLowerCase().includes(needle)) hits.push({ target, archived: false, entry: text });
    }
    if (includeArchived) {
      try {
        for (const text of archive.entriesOf(target, cwd)) {
          if (text.toLowerCase().includes(needle)) hits.push({ target, archived: true, entry: text });
        }
      } catch { /* 归档文件不存在/项目目录未知：跳过该轨 */ }
    }
  }
  const cap = Number.isFinite(limit) && limit > 0 ? Math.min(Math.floor(limit), 100) : 20;
  return { ok: true, query: String(query), count: hits.length, includeArchived: includeArchived === true, entries: hits.slice(0, cap) };
}

/** Promote one archived entry back into its main track. */
export function unarchiveEntry({ store, archive, target, match, agent, cwd }) {
  if (!['memory', 'user', 'key'].includes(target)) {
    return { ok: false, message: 'unarchive 仅支持 memory / user / key 三轨' };
  }
  const key = String(match ?? '').trim();
  if (key === '') return { ok: false, message: 'unarchive 需要 match 片段' };
  let archived;
  try {
    archived = archive.entriesOf(target, cwd);
  } catch (error) {
    return { ok: false, message: error.message };
  }
  const normalized = archived.filter((entry) => entry.includes(key));
  if (normalized.length === 0) return { ok: false, message: `归档中未找到匹配 "${key}" 的条目` };
  if (normalized.length > 1) return { ok: false, message: `归档中有 ${normalized.length} 条匹配，请提供更精确的 match` };
  const added = store.add(target, normalized[0], agent);
  if (!added.ok) return added;
  const removed = archive.remove(target, key, cwd);
  if (!removed.ok) return { ok: false, message: `已恢复主轨但归档清理失败: ${removed.message}` };
  return { ok: true, target, message: `已将 1 条归档记忆恢复到 ${target} 主轨` };
}

/** Serialize every top-level Markdown file in the memory directory to one JSON file. */
export function exportMemories({ config, outputPath }) {
  const dir = config.memoryDir;
  mkdirSync(dir, { recursive: true });
  const target = typeof outputPath === 'string' && outputPath.trim() !== ''
    ? resolve(outputPath)
    : resolve(dirname(dir), `dsh-smart-memory-plus-export-${Date.now()}.json`);
  if (!isAbsolute(target)) return { ok: false, message: 'outputPath 必须是绝对路径' };
  if (isInside(target, dir)) return { ok: false, message: '导出文件不能放在记忆目录内部' };
  const files = {};
  for (const name of readdirSync(dir).sort()) {
    if (safeMdName(name)) files[name] = readFileSync(join(dir, name), 'utf8');
  }
  const payload = {
    format: EXPORT_FORMAT,
    pluginId: 'dsh-smart-memory-plus',
    version: PLUGIN_VERSION,
    exportedAt: new Date().toISOString(),
    files,
  };
  atomicWriteJson(target, payload);
  return { ok: true, outputPath: target, fileCount: Object.keys(files).length, files: Object.keys(files), version: PLUGIN_VERSION };
}

/** Rebuild index.md from restored MEMORY.md / USER.md entries. */
export function rebuildIndexMd(dir) {
  const lines = [`# dsh Smart Memory Plus Index (${PLUGIN_VERSION})`, '', 'Index only (summaries).', ''];
  for (const name of ['USER.md', 'MEMORY.md']) {
    const file = join(dir, name);
    if (!existsSync(file)) continue;
    for (const entry of readFileSync(file, 'utf8').split(/\n§\n/)) {
      const clean = entry.replace(/^\[\d{4}-\d{2}-\d{2}[^\]]*\]\s*/, '').replace(/\[id:[^\]]*\]\s*/, '').replace(/\[summary:[^\]]*\]\s*/, '').trim();
      if (clean === '') continue;
      const flat = clean.replace(/\s+/g, ' ');
      lines.push(`- [${name}] ${flat.length > 80 ? `${flat.slice(0, 79)}…` : flat}`);
    }
  }
  lines.push('');
  writeFileSync(join(dir, 'index.md'), lines.join('\n'), 'utf8');
}

/**
 * Import a JSON export: back up the current memory directory first, restore
 * Markdown files, rebuild index.md and refresh the injected snapshot.
 */
export function importMemories({ config, filePath, onSnapshotRefresh }) {
  const dir = config.memoryDir;
  if (typeof filePath !== 'string' || !isAbsolute(filePath)) {
    return { ok: false, message: 'filePath 必须是导出 JSON 的绝对路径' };
  }
  if (!existsSync(filePath)) return { ok: false, message: `导出文件不存在: ${filePath}` };
  let payload;
  try {
    payload = JSON.parse(readFileSync(filePath, 'utf8'));
  } catch (error) {
    return { ok: false, message: `无法解析导出 JSON: ${error.message}` };
  }
  if (payload?.format !== EXPORT_FORMAT || payload?.pluginId !== 'dsh-smart-memory-plus' || !payload.files || typeof payload.files !== 'object') {
    return { ok: false, message: '无效的导出文件：format / pluginId / files 校验失败' };
  }
  for (const [name, content] of Object.entries(payload.files)) {
    if (!safeMdName(name) || typeof content !== 'string') {
      return { ok: false, message: `导出文件包含非法条目 "${name}"` };
    }
  }

  mkdirSync(dir, { recursive: true });
  const backupRoot = join(dirname(dir), '.dsh-smart-memory-plus-backups');
  const backupPath = join(backupRoot, new Date().toISOString().replace(/[:.]/g, '-'));
  mkdirSync(backupRoot, { recursive: true });
  cpSync(dir, backupPath, { recursive: true, force: true });

  for (const name of readdirSync(dir)) {
    if (safeMdName(name)) rmSync(join(dir, name), { force: true });
  }
  const restored = [];
  for (const [name, content] of Object.entries(payload.files)) {
    if (name === 'index.md') continue; // always regenerated
    writeFileSync(join(dir, name), content, 'utf8');
    restored.push(name);
  }
  rebuildIndexMd(dir);
  onSnapshotRefresh?.();
  return { ok: true, backupPath, restoredFiles: restored.sort(), indexRebuilt: true, snapshotRefreshed: true };
}

/** Force DSH's systemPrompt context provider to re-assemble on next turn. */
export function refreshSnapshotLabel() {
  return `dsh Smart Memory Plus ${PLUGIN_VERSION}: 注入快照已刷新，下一轮组装使用当前磁盘索引。`;
}
