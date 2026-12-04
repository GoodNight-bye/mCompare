import { useMemo, useState, type JSX } from 'react'
import type { TextFileResult } from '../../../shared/types'
import type { Notify, SnippetTabModel, Theme } from '../tabs'
import { errText } from '../utils'
import TextDiff from './TextDiff'

interface Props {
  tab: SnippetTabModel
  active: boolean
  theme: Theme
  onChange: (patch: Partial<SnippetTabModel>) => void
  notify: Notify
}

function textData(text: string): TextFileResult {
  return {
    kind: 'text',
    text,
    encoding: 'utf8',
    bom: false,
    size: new TextEncoder().encode(text).length
  }
}

export default function SnippetCompareTab({
  tab,
  active,
  theme,
  onChange,
  notify
}: Props): JSX.Element {
  const [reloadToken, setReloadToken] = useState(0)

  const leftData = useMemo(() => textData(tab.leftText), [tab.leftText])
  const rightData = useMemo(() => textData(tab.rightText), [tab.rightText])
  const leftLocation = useMemo(
    () => ({ kind: 'local' as const, path: `snippet-${tab.id}-left.txt` }),
    [tab.id]
  )
  const rightLocation = useMemo(
    () => ({ kind: 'local' as const, path: `snippet-${tab.id}-right.txt` }),
    [tab.id]
  )

  const applyText = (patch: Partial<SnippetTabModel>): void => {
    onChange(patch)
    setReloadToken((value) => value + 1)
  }

  const pasteSide = async (side: 'left' | 'right'): Promise<void> => {
    try {
      const text = await window.api.readClipboard()
      if (!text) {
        notify('剪贴板为空', 'info')
        return
      }
      applyText(side === 'left' ? { leftText: text } : { rightText: text })
    } catch (err) {
      notify('读取剪贴板失败: ' + errText(err), 'error')
    }
  }

  const swap = (): void => {
    applyText({ leftText: tab.rightText, rightText: tab.leftText })
  }

  const clear = (): void => {
    applyText({ leftText: '', rightText: '' })
  }

  return (
    <div className="file-compare">
      <div className="pane-toolbar snippet-toolbar">
        <span className="tag">临时文本</span>
        <span className="snippet-hint">
          不会写入文件；可直接在两侧编辑，或从剪贴板粘贴。
        </span>
        <div className="toolbar-spacer" />
        <button className="btn tiny" onClick={() => void pasteSide('left')}>
          粘贴左侧
        </button>
        <button className="btn tiny" onClick={() => void pasteSide('right')}>
          粘贴右侧
        </button>
        <button className="btn tiny" onClick={swap}>
          交换
        </button>
        <button className="btn tiny" onClick={clear}>
          清空
        </button>
      </div>
      <div className="file-body">
        <div className="text-host">
          <TextDiff
            left={{ location: leftLocation, data: leftData }}
            right={{ location: rightLocation, data: rightData }}
            active={active}
            theme={theme}
            reloadToken={reloadToken}
            ephemeral
            onContentChange={(side, text) =>
              onChange(side === 'left' ? { leftText: text } : { rightText: text })
            }
            onDirtyChange={() => undefined}
            registerSave={() => undefined}
            onReload={() => undefined}
            notify={notify}
          />
        </div>
      </div>
    </div>
  )
}
