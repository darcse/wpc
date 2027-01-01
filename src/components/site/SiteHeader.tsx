'use client'

import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {useEffect, useId, useRef, useState} from 'react'

import {NAV_LINKS, SITE_NAME} from '@/lib/site'

export function SiteHeader() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        menuButtonRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const closeMenu = () => setOpen(false)

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border bg-surface-header">
      <div className="mx-auto flex h-16 w-full max-w-site items-center justify-between gap-space-md px-margin-mobile md:px-gutter">
        <Link
          href="/"
          onClick={closeMenu}
          className="inline-flex min-h-11 items-center font-display text-logo text-text transition-colors duration-200 hover:text-accent"
        >
          {SITE_NAME}
        </Link>

        <nav
          className="-mr-4 hidden items-center md:flex"
          aria-label="주 메뉴"
        >
          {NAV_LINKS.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`)
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`inline-flex min-h-11 min-w-11 items-center px-4 text-body-md transition-colors duration-200 ${
                  active ? 'text-text' : 'text-text-muted hover:text-text'
                }`}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        <button
          ref={menuButtonRef}
          type="button"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-body-md text-text md:hidden"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={open ? '닫기' : '메뉴'}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? '닫기' : '메뉴'}
        </button>
      </div>

      <div
        id={menuId}
        hidden={!open}
        className="border-t border-border bg-surface-header md:hidden"
      >
        <nav
          className="mx-auto flex w-full max-w-site flex-col px-margin-mobile py-space-sm"
          aria-label="모바일 메뉴"
        >
          {NAV_LINKS.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`)
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                className={`flex min-h-11 items-center text-body-md transition-colors duration-200 ${
                  active ? 'text-text' : 'text-text-muted hover:text-text'
                }`}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
