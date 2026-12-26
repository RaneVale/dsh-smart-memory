#!/usr/bin/env node
/**
 * Regenerate market/index.json (DSH plugin market index, format 1).
 *
 * Usage:
 *   node scripts/update-market-index.mjs --commit <40-hex-sha> [--timestamp <unix-seconds>]
 *
 * The index pins a Git source to an exact commit, so run this AFTER the release
 * commit exists, then commit the regenerated index (see README "发布新版本").
 * Existing versions are preserved; the current package.json version is appended
 * or replaced in place.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))

function arg(name) {
  const index = process.argv.indexOf(`--${name}`)
  return index === -1 ? undefined : process.argv[index + 1]
}

const commit = arg('commit')
if (!commit || !/^[0-9a-f]{40}$/.test(commit)) {
  console.error('error: --commit <40-hex lowercase sha> is required')
  process.exit(1)
}
const timestamp = arg('timestamp') ? Number(arg('timestamp')) : Math.floor(Date.now() / 1000)
if (!Number.isInteger(timestamp) || timestamp <= 0) {
  console.error('error: --timestamp must be a positive integer (unix seconds)')
  process.exit(1)
}

const iconSvg = readFileSync(join(ROOT, 'market', 'icon.svg'), 'utf8').trim()
const icon = `data:image/svg+xml;base64,${Buffer.from(iconSvg, 'utf8').toString('base64')}`

const indexPath = join(ROOT, 'market', 'index.json')
const existing = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf8')) : { format: 1 }
const priorPlugins = Array.isArray(existing.plugins) ? existing.plugins : []
const prior = priorPlugins.find((plugin) => plugin.name === pkg.name) ?? { name: pkg.name }
const priorVersions = Array.isArray(prior.versions) ? prior.versions : []

const versions = [
  ...priorVersions.filter((entry) => entry.version !== pkg.version),
  {
    version: pkg.version,
    publishTimestamp: timestamp,
    source: { type: 'git', url: 'https://github.com/RaneVale/dsh-smart-memory-plus', commit },
    engines: { dsh: pkg.engines.dsh },
  },
].sort((left, right) => (left.version < right.version ? 1 : left.version > right.version ? -1 : 0))

const index = {
  format: 1,
  title: { en: 'dsh Smart Memory Plus', zh: 'dsh Smart Memory Plus' },
  description: {
    en: 'Official plugin index for dsh Smart Memory Plus — growing long-term memory and self-evolution host plugin for DeepSeek Harness.',
    zh: 'dsh Smart Memory Plus 官方插件索引 —— 面向 DeepSeek Harness 的成长型长期记忆与自我进化 host 插件。',
  },
  metadata: {
    categories: {
      memory: { title: { en: 'Memory', zh: '记忆' } },
    },
    labels: {
      featured: { title: { en: 'Featured', zh: '精选' } },
    },
    sortKeys: {
      stars: { title: { en: 'Stars', zh: 'Star 数' }, order: 'desc' },
    },
  },
  plugins: [
    {
      name: pkg.name,
      title: { en: 'dsh Smart Memory Plus', zh: 'dsh Smart Memory Plus' },
      description: {
        en: 'Growing long-term memory and self-evolution for DeepSeek Harness: five memory tracks, skill evolution, four-track todos, COI dispatch, session broadcast/search/advisor, prompts, scratch notes, git sync, infinite canvas, bookmarks and a full settings UI. All 15 features on by default, each switchable.',
        zh: '面向 DeepSeek Harness 的成长型长期记忆与自我进化插件：五轨记忆、技能进化、四轨待办、COI 调度、会话广播/搜索/评审、提示词、临时便签、记忆同步、无限画板、书签与完整设置页。15 项功能全部默认开启，可逐个关闭。',
      },
      icon,
      author: typeof pkg.author === 'string' ? pkg.author : pkg.author?.name ?? 'RaneVale',
      homepage: pkg.homepage,
      repository: { url: 'https://github.com/RaneVale/dsh-smart-memory-plus' },
      metadata: {
        category: 'memory',
        keywords: pkg.keywords ?? [],
        labels: ['featured'],
        sortKeys: { stars: 0 },
      },
      versions,
    },
  ],
}

writeFileSync(indexPath, `${JSON.stringify(index, null, 2)}\n`, 'utf8')
console.log(`updated market/index.json: ${pkg.name}@${pkg.version} -> ${commit.slice(0, 12)} (${versions.length} version(s))`)
