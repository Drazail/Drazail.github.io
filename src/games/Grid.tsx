import { useState, type ReactNode } from 'react'

type Props = {
  size: number
  label: string
  cell: (i: number) => { label: string; style: string; content: ReactNode }
  primary: (i: number) => void
  secondary: (i: number) => void
}
export function Grid({ size, label, cell, primary, secondary }: Props) {
  const [cursor, focus] = useState(0)
  const track = 'repeat(' + size + ',minmax(0,1fr))'
  return (
    <div
      className="stage matrix"
      role="group"
      aria-label={label}
      style={{ gridTemplateColumns: track, gridTemplateRows: track }}
    >
      {Array.from({ length: size * size }, (_, i) => {
        const { style, label, content } = cell(i)
        const x = i % size,
          y = Math.floor(i / size)
        return (
          <button
            type="button"
            key={i}
            className={style + (cursor === i ? ' cursor' : '')}
            tabIndex={cursor === i ? 0 : -1}
            aria-label={String.fromCharCode(65 + x) + (y + 1) + ' ' + label}
            onFocus={() => focus(i)}
            onClick={() => primary(i)}
            onContextMenu={(e) => {
              e.preventDefault()
              secondary(i)
            }}
            onKeyDown={(e) => {
              if (e.ctrlKey || e.metaKey || e.altKey) return
              const key = e.key.toLowerCase()
              if (key === 'f') {
                e.preventDefault()
                if (!e.repeat) secondary(i)
                return
              }
              const next =
                key === 'arrowleft'
                  ? i - Number(x > 0)
                  : key === 'arrowright'
                    ? i + Number(x < size - 1)
                    : key === 'arrowup'
                      ? i - size
                      : key === 'arrowdown'
                        ? i + size
                        : null
              if (next === null) return
              e.preventDefault()
              const buttons = e.currentTarget.parentElement!.children
              ;(buttons[next] as HTMLButtonElement | undefined)?.focus()
            }}
          >
            {content}
          </button>
        )
      })}
    </div>
  )
}
