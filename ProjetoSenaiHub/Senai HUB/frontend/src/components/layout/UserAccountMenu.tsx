import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { LayoutGrid, LogOut, Paintbrush, Settings, User as UserIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import { useAnchoredPortalStyle } from '../../hooks/useAnchoredPortalStyle'
import { UserAvatar } from '../ui/UserAvatar'

export function UserAccountMenu({ showHubLink = false }: { showHubLink?: boolean }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelStyle = useAnchoredPortalStyle(menuOpen, rootRef)

  useEffect(() => {
    if (!menuOpen) return

    const onClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setMenuOpen(false)
    }
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        triggerRef.current?.focus()
      }
    }

    panelRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    document.addEventListener('mousedown', onClickOutside)
    document.addEventListener('keydown', onEscape)
    return () => {
      document.removeEventListener('mousedown', onClickOutside)
      document.removeEventListener('keydown', onEscape)
    }
  }, [menuOpen])

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  const menu =
    menuOpen && panelStyle
      ? createPortal(
          <div
            ref={panelRef}
            id="user-account-menu"
            role="menu"
            style={panelStyle}
            className="glass-panel-menu w-52 overflow-hidden rounded-xl py-2 shadow-xl"
            onKeyDown={(event) => {
              const items = Array.from(
                event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'),
              )
              const current = items.indexOf(document.activeElement as HTMLElement)
              let next: number
              if (event.key === 'ArrowDown') next = (current + 1) % items.length
              else if (event.key === 'ArrowUp') next = (current - 1 + items.length) % items.length
              else if (event.key === 'Home') next = 0
              else if (event.key === 'End') next = items.length - 1
              else return
              event.preventDefault()
              items[next]?.focus()
            }}
          >
            {showHubLink && (
              <Link
                to="/hub"
                role="menuitem"
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-hub-text transition hover:bg-hub-bg"
                onClick={() => setMenuOpen(false)}
              >
                <LayoutGrid className="h-4 w-4 text-hub-text-muted" />
                {t('header.appHub')}
              </Link>
            )}
            <Link
              to="/perfil"
              role="menuitem"
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-hub-text transition hover:bg-hub-bg"
              onClick={() => setMenuOpen(false)}
            >
              <UserIcon className="h-4 w-4 text-hub-text-muted" />
              {t('common.profile')}
            </Link>
            <Link
              to="/temas"
              role="menuitem"
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-hub-text transition hover:bg-hub-bg"
              onClick={() => setMenuOpen(false)}
            >
              <Paintbrush className="h-4 w-4 text-hub-text-muted" />
              {t('common.themes')}
            </Link>
            <Link
              to="/configuracoes"
              role="menuitem"
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-hub-text transition hover:bg-hub-bg"
              onClick={() => setMenuOpen(false)}
            >
              <Settings className="h-4 w-4 text-hub-text-muted" />
              {t('common.settings')}
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleLogout()}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-hub-text transition hover:bg-hub-bg"
            >
              <LogOut className="h-4 w-4 text-hub-text-muted" />
              {t('common.logout')}
            </button>
          </div>,
          document.body,
        )
      : null

  return (
    <div className="relative" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setMenuOpen((open) => !open)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setMenuOpen(true)
          }
        }}
        className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition hover:bg-hub-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hub-navy"
        aria-label={`${t('common.profile')}: ${user?.name ?? t('common.user')}`}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        aria-controls="user-account-menu"
      >
        <UserAvatar name={user?.name} avatarUrl={user?.avatar_url} />
        <div className="hidden text-left sm:block">
          <p className="truncate text-sm font-semibold text-hub-text">{user?.name ?? t('common.user')}</p>
          <p className="truncate text-xs text-hub-text-muted">{user?.role_label ?? t('common.role')}</p>
        </div>
      </button>
      {menu}
    </div>
  )
}
