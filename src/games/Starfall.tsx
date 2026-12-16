import { useState } from 'react'
import { Game, usePlaying, useSave, useKeys, useTick, beep, type Props } from './arcade'
import './starfall.css'

const cols = 6,
  rows = 11
const symbols = [
  '',
  'M5 0h2v3h2v2h3v2H9v2H7v3H5V9H3V7H0V5h3V3h2Z',
  'M4 0h4v1H6v2H4v5h2v1h4V7h1v3H9v1H7v1H4v-1H2V9H1V3h1V1h2Z',
  'M6 0l6 6-6 6-6-6ZM6 3l3 3-3 3-3-3Z',
  'M3 1h2v2h2V1h2v2h2v2H9v2h2v2H9v2H7V9H5v2H3V9H1V7h2V5H1V3h2ZM5 5v2h2V5Z',
  'M4 1h4v1h2v2h1v4h-1v2H8v1H4v-1H2V8H1V4h1V2h2Z',
]
function trio() {
  return Array.from({ length: 3 }, () => 1 + Math.floor(Math.random() * 5))
}
function start(best = 0) {
  const cells = Array<number>(rows * cols).fill(0)
  cells.splice(-12, 12, 0, 0, 0, 0, 2, 0, 1, 1, 0, 3, 4, 5)
  return {
    cells,
    x: 2,
    y: 0,
    piece: [4, 3, 1],
    next: trio(),
    score: 0,
    best,
    cleared: 0,
    chain: 0,
    over: false,
    flash: [] as number[],
  }
}
type State = ReturnType<typeof start>
export function matches(cells: number[]) {
  const marked = new Set<number>()
  cells.forEach((color, i) => {
    if (!color) return
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [-1, 1],
    ]) {
      const end = (i % cols) + dx * 2,
        step = dy * cols + dx
      if (end >= 0 && end < cols && cells[i + step] === color && cells[i + 2 * step] === color)
        for (let j = 0; j < 3; j++) marked.add(i + j * step)
    }
  })
  return [...marked]
}
function settle(state: State, cells: number[], chain: number) {
  const flash = matches(cells)
  if (flash.length) {
    const score = state.score + flash.length * 10 * chain
    beep(480 + chain * 110)
    return {
      ...state,
      cells,
      flash,
      chain,
      score,
      best: Math.max(score, state.best),
      cleared: state.cleared + flash.length,
    }
  }
  const over = [2, 8, 14].some((i) => cells[i] !== 0)
  if (over) beep(98)
  return { ...state, cells, x: 2, y: 0, piece: state.next, next: trio(), flash, over }
}
function landing({ cells, x, y }: State) {
  while (y + 3 < rows && !cells[(y + 3) * cols + x]) y++
  return y
}
function step(state: State, action: string) {
  const { x, y, cells, piece, flash } = state
  if (state.over) return state
  if (flash.length) {
    if (action !== 'tick') return state
    const board = Array<number>(cells.length).fill(0)
    for (let c = 0; c < cols; c++) {
      let to = (rows - 1) * cols + c
      for (let i = to; i >= 0; i -= cols)
        if (cells[i] && !flash.includes(i)) {
          board[to] = cells[i]
          to -= cols
        }
    }
    return settle(state, board, state.chain + 1)
  }
  if (action === 'cycle') {
    beep(523)
    return { ...state, piece: [piece[2], piece[0], piece[1]] }
  }
  if (action === 'left' || action === 'right') {
    const col = x + (action === 'left' ? -1 : 1)
    return col >= 0 && col < cols && !cells[(y + 2) * cols + col] ? { ...state, x: col } : state
  }
  const floor = landing(state)
  if (action !== 'drop' && y < floor) return { ...state, y: y + 1 }
  const board = cells.slice()
  piece.forEach((color, j) => (board[(floor + j) * cols + x] = color))
  beep(165)
  return settle({ ...state, chain: 0 }, board, 1)
}
function gem(n: number) {
  return n ? (
    <span className={'gem g' + n}>
      <svg width="72%" aria-hidden="true" viewBox="0 0 12 12" shapeRendering="crispEdges">
        <path d={symbols[n]} fill="currentColor" fillRule="evenodd" />
      </svg>
    </span>
  ) : null
}
export default function Starfall({ active }: Props) {
  const [state, set] = useSave('starfall', () => start())
  const [ready, run] = useState(false)
  const playing = usePlaying(active) && ready && !state.over
  const { cells, x, y, piece, flash, chain, score, over } = state
  const level = 1 + Math.floor(state.cleared / 24)
  const floor = landing(state)
  const move = (action: string) => {
    if (playing) set(step(state, action))
  }
  useTick(
    () => move('tick'),
    playing ? (flash.length ? 310 : Math.max(210, 850 - level * 55)) : null,
  )
  function toggle() {
    if (over) {
      set(start(state.best))
      run(true)
    } else run(!ready)
  }
  useKeys(active, (key, e) => {
    if (key === 'p' || (key === ' ' && (!ready || over))) {
      e.preventDefault()
      if (!e.repeat) toggle()
      return
    }
    const action: Record<string, string> = {
      arrowleft: 'left',
      arrowright: 'right',
      arrowup: 'cycle',
      arrowdown: 'down',
      ' ': 'drop',
    }
    if (playing && action[key]) {
      e.preventDefault()
      if (key !== ' ' || !e.repeat) move(action[key])
    }
  })
  return (
    <Game name="Starfall" stats={'Best ' + state.best}>
      <div className="play-area stars">
        <div className="skygrid stage" aria-label="Star field">
          {cells.map((n, i) => {
            const row = Math.floor(i / cols)
            const falling = !flash.length && !over && i % cols === x
            const ghost = falling && row >= floor && row < floor + 3
            const current = falling && piece[row - y]
            return (
              <div
                key={i}
                className={flash.includes(i) ? 'burst' : current ? 'falling' : ghost ? 'ghost' : ''}
              >
                {gem(current || n || (ghost ? piece[row - floor] : 0))}
              </div>
            )
          })}
          {!playing && (
            <div className="veil">
              {over && <strong>Sky full</strong>}
              <button className="raised primary" onClick={toggle}>
                {over ? 'Play again' : state.score || y || ready ? 'Resume' : 'Play'}
              </button>
            </div>
          )}
        </div>
        <div className="telemetry">
          <span>
            Score<b>{score}</b>
          </span>
          <span>
            Level<b>{level}</b>
          </span>
          <span>Next</span>
          <div className="forecast">
            {state.next.map((n, i) => (
              <div key={i}>{gem(n)}</div>
            ))}
          </div>
          {chain > 1 && <b>×{chain}</b>}
          <button className="raised" disabled={!playing} onClick={toggle}>
            Pause
          </button>
        </div>
      </div>
      <div className="controls">
        {[
          ['left', '←', 'Left'],
          ['cycle', '↻', 'Cycle'],
          ['right', '→', 'Right'],
          ['drop', 'Drop', 'Drop'],
        ].map(([a, label, title]) => (
          <button
            key={a}
            aria-label={title}
            className="raised"
            disabled={!playing}
            onClick={() => move(a)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="hint">
        Line up three alike in any direction. ↑ cycles the trio. Space drops it.
      </p>
    </Game>
  )
}
