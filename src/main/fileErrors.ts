/**
 * True for "file does not exist" errors from local fs or SFTP.
 *
 * SFTP servers report status code 2 (SSH_FX_NO_SUCH_FILE); local fs uses
 * ENOENT. Permission errors and other failures must stay visible as errors.
 */
export function isMissingFileError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const code = (error as { code?: unknown }).code
  if (code === 'ENOENT' || code === 2) return true
  const message =
    error instanceof Error ? error.message : String((error as { message?: unknown }).message ?? '')
  return /ENOENT|no such file|does not exist|不存在/i.test(message)
}
