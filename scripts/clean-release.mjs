/*
 * Clean build outputs before packaging.
 *
 *   node scripts/clean-release.mjs all    remove the whole release directory
 *   node scripts/clean-release.mjs win    remove only Windows outputs
 *   node scripts/clean-release.mjs linux  remove only Linux outputs
 *
 * Platform-specific modes keep the other platform's artifacts, so a Windows
 * build followed by a Linux build can share one release directory.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const releaseDir = path.join(projectRoot, 'release')
const mode = process.argv[2] || 'all'

function fail(target, error) {
  console.error(
    `[mCompare] 无法清理 ${path.relative(projectRoot, target)}。` +
      '如果 mCompare 正在运行，请先关闭它，再重新构建。'
  )
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
}

function remove(target) {
  try {
    fs.rmSync(target, { recursive: true, force: true })
  } catch (error) {
    fail(target, error)
  }
}

if (mode === 'all') {
  remove(releaseDir)
  fs.mkdirSync(releaseDir, { recursive: true })
  console.log('[mCompare] cleaned entire release directory')
  process.exit(0)
}

if (mode !== 'win' && mode !== 'linux') {
  console.error(`[mCompare] unknown clean mode: ${mode} (expected all, win or linux)`)
  process.exit(1)
}

if (!fs.existsSync(releaseDir)) {
  fs.mkdirSync(releaseDir, { recursive: true })
  process.exit(0)
}

const winPattern = /^mCompare-.*\.exe(?:\.blockmap)?$/i
const linuxPattern = /^mCompare-.*\.(?:AppImage|deb|tar\.gz)$/i
const shared = new Set(['builder-debug.yml'])
const removed = []

for (const name of fs.readdirSync(releaseDir)) {
  const winOnly =
    winPattern.test(name) ||
    name === 'latest.yml' ||
    name === 'win-unpacked' ||
    name === '.icon-ico'
  const linuxOnly =
    linuxPattern.test(name) ||
    name === 'latest-linux.yml' ||
    name === 'linux-unpacked' ||
    name === '.icon-png'
  const shouldRemove =
    shared.has(name) || (mode === 'win' ? winOnly : linuxOnly)
  if (!shouldRemove) continue
  remove(path.join(releaseDir, name))
  removed.push(name)
}

console.log(
  removed.length > 0
    ? `[mCompare] cleaned ${mode} outputs: ${removed.join(', ')}`
    : `[mCompare] no ${mode} outputs to clean`
)
