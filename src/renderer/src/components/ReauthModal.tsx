import { useEffect, useRef, useState, type JSX } from 'react'
import type { ConnectionView } from '../../../shared/types'
import { errText } from '../utils'

interface Props {
  connectionId: string
  connections: ConnectionView[]
  onCancel: () => void
  onSaved: () => Promise<void> | void
}

export default function ReauthModal({
  connectionId,
  connections,
  onCancel,
  onSaved
}: Props): JSX.Element {
  const connection = connections.find((item) => item.id === connectionId)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  const save = async (): Promise<void> => {
    if (!connection) {
      setError('连接不存在，可能已被删除。')
      return
    }
    if (!password) {
      setError('请输入密码')
      return
    }
    setBusy(true)
    setError('')
    try {
      await window.api.saveConnection({
        id: connection.id,
        name: connection.name,
        host: connection.host,
        port: connection.port,
        username: connection.username,
        password
      })
      await onSaved()
    } catch (err) {
      setError(errText(err))
      setBusy(false)
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <div className="modal reauth-modal">
        <div className="modal-header">
          <div>
            <h2>SSH 认证失败</h2>
            <p className="sub">
              {connection
                ? `${connection.name} · ${connection.username}@${connection.host}:${connection.port}`
                : '连接不存在'}
            </p>
          </div>
          <button className="btn ghost icon" onClick={onCancel} title="取消">
            ×
          </button>
        </div>
        <div className="modal-body reauth-body">
          <p className="reauth-message">
            {connection
              ? '密码错误或已在服务器上修改。请输入新密码，保存后会自动重试刚才的操作。'
              : '这个 SSH 连接已经不存在，请取消后回到 SSH 连接管理重新创建。'}
          </p>
          {connection && (
            <>
              <label className="field">
                <span>新密码</span>
                <input
                  ref={inputRef}
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      void save()
                    }
                  }}
                  placeholder="输入该连接的新密码"
                  disabled={busy}
                />
              </label>
              {error && <div className="form-message error">{error}</div>}
              <div className="form-actions">
                <button className="btn" onClick={onCancel} disabled={busy}>
                  取消
                </button>
                <button
                  className="btn primary"
                  onClick={() => void save()}
                  disabled={busy || !password}
                >
                  {busy ? '保存中…' : '保存并重试'}
                </button>
              </div>
            </>
          )}
          {!connection && (
            <div className="form-actions">
              <button className="btn" onClick={onCancel}>
                关闭
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
