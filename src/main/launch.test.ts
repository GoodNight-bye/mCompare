import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { isNewWindowLaunch, parseLaunch } from './launch'

let root = ''
let fileA = ''
let fileB = ''
let dirA = ''
let dirB = ''
const exe = path.join(os.tmpdir(), 'mcompare-test.exe')

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'mcompare-launch-'))
  fileA = path.join(root, 'a.txt')
  fileB = path.join(root, 'b.txt')
  dirA = path.join(root, 'dirA')
  dirB = path.join(root, 'dirB')
  fs.writeFileSync(fileA, 'a')
  fs.writeFileSync(fileB, 'b')
  fs.mkdirSync(dirA)
  fs.mkdirSync(dirB)
})

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true })
})

const parse = (argv: string[]) => parseLaunch(argv, { appPath: root, execPath: exe })

describe('parseLaunch', () => {
  it('detects file and folder pairs', () => {
    expect(parse([exe, fileA, fileB])).toEqual({ kind: 'file', paths: [fileA, fileB] })
    expect(parse([exe, dirA, dirB])).toEqual({ kind: 'folder', paths: [dirA, dirB] })
  })

  it('ignores the app path and executable path', () => {
    expect(parse([exe, root, '--new-window'])).toEqual({ kind: 'none', paths: [] })
  })

  it('opens an empty tab for jump-list flags without paths', () => {
    expect(parse([exe, '--new-window', '--new-file'])).toEqual({ kind: 'file', paths: [] })
    expect(parse([exe, '--new-window', '--new-folder'])).toEqual({
      kind: 'folder',
      paths: []
    })
  })

  it('rejects mixed file/folder pairs', () => {
    expect(parse([exe, fileA, dirA])).toEqual({ kind: 'none', paths: [fileA, dirA] })
  })

  it('recognises the new-window flag', () => {
    expect(isNewWindowLaunch([exe, '--new-window'])).toBe(true)
    expect(isNewWindowLaunch([exe, fileA])).toBe(false)
  })
})
