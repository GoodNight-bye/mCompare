const AUTH_MESSAGE = 'SSH 密码错误或已修改，请重新输入密码后重试。'
const AUTH_CODE_RE = /SSH_AUTH_FAILED:([^:\s]+)/

export function isSshAuthFailure(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const level = (error as { level?: unknown }).level
  if (level === 'client-authentication') return true
  const message =
    error instanceof Error
      ? error.message
      : String((error as { message?: unknown }).message ?? '')
  return /all configured authentication methods failed|authentication failed/i.test(message)
}

export function sshAuthFailureError(connectionId: string): Error {
  return new Error(`SSH_AUTH_FAILED:${connectionId}:${AUTH_MESSAGE}`)
}

export function sshAuthConnectionId(error: unknown): string | null {
  const message = error instanceof Error ? error.message : String(error)
  const match = AUTH_CODE_RE.exec(message)
  return match ? match[1] : null
}

export function friendlySshError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  if (AUTH_CODE_RE.test(message)) return AUTH_MESSAGE
  return message
}
