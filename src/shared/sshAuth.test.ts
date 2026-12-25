import { describe, expect, it } from 'vitest'
import {
  friendlySshError,
  isSshAuthFailure,
  sshAuthConnectionId,
  sshAuthFailureError
} from './sshAuth'

describe('sshAuth errors', () => {
  it('recognises ssh2 authentication failures', () => {
    expect(isSshAuthFailure({ level: 'client-authentication', message: 'failed' })).toBe(true)
    expect(
      isSshAuthFailure(new Error('All configured authentication methods failed'))
    ).toBe(true)
  })

  it('does not classify unrelated network errors as auth failures', () => {
    expect(isSshAuthFailure(new Error('connect ETIMEDOUT'))).toBe(false)
    expect(isSshAuthFailure(null)).toBe(false)
  })

  it('round-trips the connection id through the auth error prefix', () => {
    const error = sshAuthFailureError('abc-123')
    expect(sshAuthConnectionId(error)).toBe('abc-123')
    expect(friendlySshError(error)).toContain('密码错误或已修改')
  })

  it('finds the code after scan-layer wrapping', () => {
    expect(sshAuthConnectionId(new Error('左侧读取失败: SSH_AUTH_FAILED:c1:密码错误'))).toBe('c1')
  })

  it('leaves unrelated error messages untouched', () => {
    expect(friendlySshError(new Error('网络错误'))).toBe('网络错误')
  })
})
