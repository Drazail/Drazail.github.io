import { useEffect, useRef, useState, type ReactNode } from 'react'
import { chime } from '../prefs'
import './arcade.css'

export type Props = { active: boolean }
export const beep = (hz: number) => chime(hz, 'square')

export function useSave<T>(game: string, start: () => T) {
  const key = 'drazail:arcade:v1:' + game
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key)
      if (saved) return JSON.parse(saved)
    } catch {
      /* Storage can be disabled in a private tab. */
    }
    return start()
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* Continue in memory. */
    }
  }, [key, value])
  return [value, setValue] as const
}

export function usePlaying(active: boolean) {
  const [visible, setVisible] = useState(!document.hidden)
  useEffect(() => {
    const change = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', change)
    return () => document.removeEventListener('visibilitychange', change)
  }, [])
  return active && visible
}

export function useKeys(active: boolean, handle: (key: string, event: KeyboardEvent) => void) {
  useEffect(() => {
    if (!active) return
    const listener = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented) return
      handle(event.key.toLowerCase(), event)
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [active, handle])
}

export function useTick(fn: () => void, delay: number | null) {
  const action = useRef(fn)
  useEffect(() => {
    action.current = fn
  })
  useEffect(() => {
    if (delay === null) return
    const id = window.setInterval(() => action.current(), delay)
    return () => clearInterval(id)
  }, [delay])
}

export function Game({
  name,
  stats,
  children,
}: {
  name: string
  stats: string
  children: ReactNode
}) {
  return (
    <div className="arcade" aria-label={name} role="group">
      <div className="marquee">
        <h2>{name}</h2>
        <span>{stats}</span>
      </div>
      {children}
    </div>
  )
}

export function seeded(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
