import fs from 'node:fs'
import path from 'node:path'
import type { LaunchRequest } from '../shared/types'

export interface LaunchParseOptions {
  appPath: string
  execPath: string
}

export function isNewWindowLaunch(argv: string[]): boolean {
  return argv.includes('--new-window')
}

/**
 * Turn command-line arguments into a launch request.
 *
 * Flags such as `--new-window` / `--new-file` are ignored as paths, but the
 * latter two let taskbar jump-list tasks open an empty comparison tab.
 */
export function parseLaunch(argv: string[], options: LaunchParseOptions): LaunchRequest {
  const candidates: string[] = []
  const appPath = path.resolve(options.appPath)
  const execPath = path.resolve(options.execPath)
  const wantsFile = argv.includes('--new-file')
  const wantsFolder = argv.includes('--new-folder')

  for (const raw of argv.slice(1)) {
    if (!raw || raw.startsWith('-')) continue
    let resolved: string
    try {
      resolved = path.resolve(raw)
    } catch {
      continue
    }
    if (resolved === appPath || resolved === execPath) continue
    try {
      const st = fs.statSync(resolved)
      if (st.isFile() || st.isDirectory()) candidates.push(resolved)
    } catch {
      /* not a real path (dev flags etc.) */
    }
  }

  const unique = candidates.slice(0, 2)
  if (unique.length === 0) {
    if (wantsFile) return { kind: 'file', paths: [] }
    if (wantsFolder) return { kind: 'folder', paths: [] }
    return { kind: 'none', paths: [] }
  }
  if (unique.length === 1) {
    try {
      return {
        kind: fs.statSync(unique[0]).isDirectory() ? 'folder' : 'file',
        paths: unique
      }
    } catch {
      return { kind: 'none', paths: [] }
    }
  }
  try {
    const leftDir = fs.statSync(unique[0]).isDirectory()
    const rightDir = fs.statSync(unique[1]).isDirectory()
    if (leftDir !== rightDir) return { kind: 'none', paths: unique }
    return { kind: leftDir ? 'folder' : 'file', paths: unique }
  } catch {
    return { kind: 'none', paths: [] }
  }
}
