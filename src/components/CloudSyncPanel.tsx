import { AlertCircle, CheckCircle2, LogOut, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { clearSupabaseConfig, isValidSupabaseUrl, loadSupabaseConfig, saveSupabaseConfig, type SupabaseConfig } from '../sync/config'
import { resetSupabaseClient } from '../sync/client'
import { countPending, observeAuth, sendMagicLink, signOut, syncNow } from '../sync/engine'
import { useSyncStore } from '../sync/syncStore'
import { Modal } from './Modal'
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from './uiClasses'

interface CloudSyncPanelProps {
  open: boolean
  onClose: () => void
}

export function CloudSyncPanel({ open, onClose }: CloudSyncPanelProps) {
  const [config, setConfig] = useState<SupabaseConfig | null>(() => loadSupabaseConfig())
  const [url, setUrl] = useState('')
  const [anonKey, setAnonKey] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  const { status, user, lastSyncedAt, pendingCount, setStatus, setUser, setLastSyncedAt, setPendingCount } =
    useSyncStore()

  useEffect(() => {
    const saved = loadSupabaseConfig()
    setConfig(saved)
    setUrl(saved?.url ?? '')
    setAnonKey(saved?.anonKey ?? '')
  }, [open])

  useEffect(() => {
    if (!config) {
      setUser(null)
      return
    }
    return observeAuth(config, setUser)
  }, [config, setUser])

  const refreshPending = useCallback(async () => {
    if (!config || !user) {
      setPendingCount(0)
      return
    }
    try {
      setPendingCount(await countPending(config, user))
    } catch {
      setPendingCount(0)
    }
  }, [config, setPendingCount, user])

  useEffect(() => {
    void refreshPending()
  }, [refreshPending, user])

  const handleSync = useCallback(async () => {
    if (!config || !user) {
      setMessage('请先配置并完成登录')
      return
    }
    setStatus('syncing', '正在同步…')
    setMessage('')
    try {
      await syncNow(config, user)
      const now = new Date().toISOString()
      setLastSyncedAt(now)
      setStatus('idle', '云端已同步')
      setMessage('同步完成')
      await refreshPending()
    } catch (cause) {
      const text = cause instanceof Error ? cause.message : '同步失败'
      setStatus('error', text)
      setMessage(text)
    }
  }, [config, refreshPending, setLastSyncedAt, setStatus, user])

  useEffect(() => {
    if (!config || !user) {
      return
    }
    const timer = window.setInterval(() => void handleSync(), 60000)
    return () => window.clearInterval(timer)
  }, [config, handleSync, user])

  function handleSaveConfig(): void {
    if (!isValidSupabaseUrl(url) || !anonKey.trim()) {
      setMessage('请填写有效的 Supabase URL 和 anon key')
      return
    }
    const next = { url: url.trim().replace(/\/$/, ''), anonKey: anonKey.trim() }
    saveSupabaseConfig(next)
    resetSupabaseClient()
    setConfig(next)
    setMessage('配置已保存到本机')
  }

  function handleClearConfig(): void {
    clearSupabaseConfig()
    resetSupabaseClient()
    setConfig(null)
    setUser(null)
    setStatus('idle', '尚未连接云端')
    setMessage('已清除云端配置，本地数据不受影响')
  }

  async function handleMagicLink(): Promise<void> {
    if (!config) {
      setMessage('请先保存 Supabase 配置')
      return
    }
    try {
      setMessage('')
      await sendMagicLink(config, email.trim())
      setMessage('登录链接已发送，请前往邮箱确认')
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : '发送登录链接失败')
    }
  }

  async function handleSignOut(): Promise<void> {
    if (!config) {
      return
    }
    try {
      await signOut(config)
      setUser(null)
      setMessage('已退出云端账号，本地数据仍可使用')
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : '退出失败')
    }
  }

  return (
    <Modal
      open={open}
      title="云端同步"
      subtitle="本地 IndexedDB 始终是离线真源；登录后才会上传和拉取云端数据"
      onClose={onClose}
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-line bg-surface-raised p-4">
          <p className="note-label">STATUS</p>
          <div className="mt-2 flex items-center gap-2 text-sm">
            {status === 'error' ? (
              <AlertCircle size={15} strokeWidth={1.6} className="text-red-700" />
            ) : (
              <CheckCircle2 size={15} strokeWidth={1.6} className="text-accent" />
            )}
            <span>{status === 'syncing' ? '正在同步…' : status === 'error' ? '同步出错' : user ? '已登录' : '未登录'}</span>
          </div>
          <p className="mt-2 text-xs leading-6 text-ink-muted">
            {user ? `账号：${user.email ?? '已登录用户'}` : '未登录时只使用本地数据，不会丢失任何内容。'}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            待同步变更：{pendingCount} 项
            {lastSyncedAt ? ` · 上次同步 ${new Date(lastSyncedAt).toLocaleString('zh-CN')}` : ''}
          </p>
        </div>

        <div className="space-y-3">
          <p className="note-label">PROJECT CONFIG</p>
          <label className="block">
            <span className={labelClass}>Supabase URL</span>
            <input
              className={`${inputClass} mt-1`}
              placeholder="https://your-project.supabase.co"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
            />
          </label>
          <label className="block">
            <span className={labelClass}>anon key</span>
            <input
              type="password"
              className={`${inputClass} mt-1`}
              placeholder="公开 anon key"
              value={anonKey}
              onChange={(event) => setAnonKey(event.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primaryButtonClass} onClick={handleSaveConfig}>
              保存配置
            </button>
            <button type="button" className={secondaryButtonClass} onClick={handleClearConfig}>
              清除配置
            </button>
          </div>
          <p className="text-xs leading-6 text-ink-muted">
            首次使用请在 Supabase SQL Editor 执行 <code>supabase/migrations/0001_init.sql</code>，
            建立数据表、行级权限和私有素材桶。
          </p>
        </div>

        {config ? (
          <div className="space-y-3 border-t border-line pt-5">
            <p className="note-label">ACCOUNT</p>
            {user ? (
              <div className="flex flex-wrap gap-2">
                <button type="button" className={primaryButtonClass} onClick={() => void handleSync()}>
                  <span className="inline-flex items-center gap-2">
                    <RefreshCw size={15} strokeWidth={1.6} />
                    立即同步
                  </span>
                </button>
                <button type="button" className={secondaryButtonClass} onClick={() => void handleSignOut()}>
                  <span className="inline-flex items-center gap-2">
                    <LogOut size={15} strokeWidth={1.6} />
                    退出登录
                  </span>
                </button>
              </div>
            ) : (
              <>
                <label className="block">
                  <span className={labelClass}>邮箱</span>
                  <input
                    type="email"
                    className={`${inputClass} mt-1`}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className={primaryButtonClass}
                  disabled={!email.trim()}
                  onClick={() => void handleMagicLink()}
                >
                  发送登录链接
                </button>
              </>
            )}
          </div>
        ) : null}

        {message ? <p className="text-sm text-ink-muted">{message}</p> : null}
      </div>
    </Modal>
  )
}
