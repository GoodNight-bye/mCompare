import { describe, expect, it } from 'vitest'
import { isMissingFileError } from './fileErrors'

describe('isMissingFileError', () => {
  it('recognises local ENOENT errors', () => {
    const error = Object.assign(new Error('ENOENT: no such file or directory'), {
      code: 'ENOENT'
    })
    expect(isMissingFileError(error)).toBe(true)
  })

  it('recognises SFTP status code 2 and messages', () => {
    expect(isMissingFileError({ code: 2, message: 'No such file' })).toBe(true)
    expect(isMissingFileError(new Error('No such file'))).toBe(true)
  })

  it('does not hide permission or unrelated errors', () => {
    expect(isMissingFileError({ code: 3, message: 'Permission denied' })).toBe(false)
    expect(isMissingFileError(new Error('EACCES: permission denied'))).toBe(false)
    expect(isMissingFileError(new Error('connection lost'))).toBe(false)
    expect(isMissingFileError(null)).toBe(false)
  })
})
