/**
 * dsh Smart Memory Plus (dsh-smart-memory-plus) V1.0.0
 * Temporary scratch note tab ("临时信息"): short-term free Markdown note
 * persisted at <memoryDir>/scratch.md via /smart-memory/api/scratch.
 */
import { useCallback, useEffect, useState } from 'react'
import type { ConvViewProps } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { Translate } from '@deepseek-ai/dsh-client-ui-slots'
import { uiLang } from './ui-locale.ts'

const LABELS = {
  zh: {
    title: '临时信息',
    hint: '短期便签，自由 Markdown，保存在记忆目录下的 scratch.md（重启不丢，不注入上下文）。整理完后可迁移到五轨记忆或清空。',
    save: '保存便签',
    saving: '保存中…',
    saved: '已保存',
    failed: '保存失败',
    shortcut: 'Ctrl/Cmd + S 保存',
    placeholder: '随手记下临时想法、待整理的片段或当前任务的短期上下文…',
  },
  en: {
    title: 'Scratch',
    hint: 'Short-term free Markdown note persisted to scratch.md under the memory dir (survives restarts, never injected into context). Move refined notes into the five memory tracks when done.',
    save: 'Save note',
    saving: 'Saving…',
    saved: 'Saved',
    failed: 'Save failed',
    shortcut: 'Ctrl/Cmd + S to save',
    placeholder: 'Jot down temporary ideas, snippets to organize, or short-lived task context…',
  },
}

export function ScratchView({ t }: ConvViewProps & { t: Translate }): JSX.Element {
  const l = LABELS[uiLang()] ?? LABELS.zh
  const [content, setContent] = useState('')
  const [status, setStatus] = useState<string>('')
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    let alive = true
    void fetch('/smart-memory/api/scratch')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data: { content?: string }) => {
        if (!alive) return
        setContent(String(data.content ?? ''))
        setDirty(false)
      })
      .catch(() => {
        if (alive) setStatus(l.failed)
      })
    return () => { alive = false }
  }, [])

  const save = useCallback(async (): Promise<void> => {
    setBusy(true)
    try {
      const res = await fetch('/smart-memory/api/scratch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setStatus(l.saved)
      setDirty(false)
    } catch {
      setStatus(l.failed)
    } finally {
      setBusy(false)
    }
  }, [content])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void save()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [save])

  return (
    <div className="me-block" style={{ padding: '12px 16px' }}>
      <div className="me-block-head">
        <h3 className="me-heading">{t('scratchTab.label') || l.title}</h3>
      </div>
      <p className="me-help">{l.hint}</p>
      <textarea
        value={content}
        onChange={(event) => { setContent(event.target.value); setDirty(true) }}
        placeholder={l.placeholder}
        rows={16}
        style={{ width: '100%', boxSizing: 'border-box', fontFamily: 'monospace', fontSize: '13px', padding: '10px', resize: 'vertical' }}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
        <button type="button" className="me-btn me-btn-ok" disabled={busy} onClick={() => void save()}>
          {busy ? l.saving : l.save}{dirty ? ' *' : ''}
        </button>
        <span className="me-muted">{status || l.shortcut}</span>
      </div>
    </div>
  )
}
