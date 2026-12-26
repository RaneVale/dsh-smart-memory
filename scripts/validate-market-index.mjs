#!/usr/bin/env node
/**
 * Validate market/index.json with the official DSH validator
 * (@deepseek-ai/dsh-plugin-market-index) and cross-check it against package.json.
 *
 * Usage: npm run validate:market
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseMarketIndex, marketInstallTarget } from '@deepseek-ai/dsh-plugin-market-index'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const raw = JSON.parse(readFileSync(join(ROOT, 'market', 'index.json'), 'utf8'))

// The canonical URL where the index is served (must stay in sync with README).
const INDEX_URL = 'https://cdn.jsdelivr.net/gh/RaneVale/dsh-smart-memory-plus@main/market/index.json'

const failures = []
const check = (condition, message) => {
  if (!condition) failures.push(message)
}

let index
try {
  index = parseMarketIndex(raw, INDEX_URL)
} catch (error) {
  console.error(`FAIL ${error?.path ?? '$'}: ${error?.message ?? error}`)
  process.exit(1)
}

const plugin = index.plugins.find((entry) => entry.name === pkg.name)
check(Boolean(plugin), `plugins[] must contain ${pkg.name}`)
if (plugin) {
  const versions = plugin.versions.map((entry) => entry.version)
  check(versions.includes(pkg.version), `versions[] must include package.json version ${pkg.version}`)
  const latest = plugin.versions[0]
  check(latest?.version === pkg.version, `highest listed version ${latest?.version} must equal package.json version ${pkg.version}`)
  check(latest?.engines?.dsh === pkg.engines.dsh, `engines.dsh ${latest?.engines?.dsh} must equal package.json engines.dsh ${pkg.engines.dsh}`)
  check(latest?.source?.type === 'git' && /^[0-9a-f]{40}$/.test(latest.source.commit ?? ''), 'latest version must pin a 40-hex git commit')
  check(Array.isArray(plugin.metadata.keywords) && plugin.metadata.keywords.length > 0, 'keywords must not be empty')
  if (latest) {
    const target = marketInstallTarget(plugin.name, latest)
    console.log(`install spec: ${target.spec}`)
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL ${failure}`)
  process.exit(1)
}

const versionSummary = plugin.versions.map((entry) => entry.version).join(', ')
console.log(`PASS format=${index.format} title=${JSON.stringify(index.title)} plugins=${index.plugins.length} ${pkg.name} versions=[${versionSummary}]`)
