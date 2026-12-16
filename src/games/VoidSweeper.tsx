import { useState } from 'react'
import { Game, useSave, beep } from './arcade'
import { Grid } from './Grid'
import './void.css'

const size = 8,
  count = 10,
  total = size * size
const indices = Array.from({ length: total }, (_, i) => i)
const near = indices.map((i) =>
  indices.filter(
    (j) =>
      i !== j &&
      Math.abs((i % size) - (j % size)) <= 1 &&
      Math.abs(Math.floor(i / size) - Math.floor(j / size)) <= 1,
  ),
)
const fresh = (best = 0) => ({
  voids: [] as number[],
  open: [] as number[],
  marks: [] as number[],
  hit: -1,
  moves: 0,
  best,
})
function populate(first: number) {
  const free = indices.filter((i) => i !== first && !near[first].includes(i))
  return Array.from(
    { length: count },
    () => free.splice(Math.floor(Math.random() * free.length), 1)[0],
  )
}
const adjacent = (i: number, list: number[]) => near[i].filter((j) => list.includes(j)).length

export default function VoidSweeper() {
  const [game, set] = useSave('void', () => fresh())
  const [marking, mode] = useState(false)
  const { marks, voids, open, hit, moves, best } = game
  const won = open.length === total - count,
    done = won || hit !== -1
  function mark(i: number) {
    if (done || open.includes(i)) return
    const remove = marks.includes(i)
    if (!remove && marks.length === count) return
    set({ ...game, marks: remove ? marks.filter((n) => n !== i) : [...marks, i] })
    beep(remove ? 330 : 524)
  }
  function scan(i: number) {
    if (done || marks.includes(i)) return
    const hazards = voids.length ? voids : populate(i)
    const exposed = new Set(open)
    if (exposed.has(i) && adjacent(i, hazards) !== adjacent(i, marks)) return
    const queue = exposed.has(i) ? [...near[i]] : [i]
    let collision = -1
    while (queue.length) {
      const n = queue.pop()!
      if (exposed.has(n) || marks.includes(n)) continue
      if (hazards.includes(n)) {
        collision = n
        break
      }
      exposed.add(n)
      if (!adjacent(n, hazards)) queue.push(...near[n])
    }
    if (exposed.size === open.length && collision === -1) return
    const win = exposed.size === total - count
    set({
      ...game,
      open: [...exposed],
      voids: hazards,
      moves: moves + 1,
      hit: collision,
      best: win ? Math.min(best || Infinity, moves + 1) : best,
    })
    beep(win ? 988 : collision !== -1 ? 98 : 392)
  }
  return (
    <Game name="Void Sweeper" stats={'Best ' + (best || '—') + ' scans'}>
      <div className="stats" role="status">
        <span>
          {won ? 'Sector clear!' : done ? 'Signal lost' : count - marks.length + ' beacons left'}
        </span>
        <span>
          {moves} {moves === 1 ? 'scan' : 'scans'}
        </span>
      </div>
      <div className="play-area">
        <Grid
          size={size}
          label="Star field"
          primary={marking ? mark : scan}
          secondary={mark}
          cell={(i) => {
            const flagged = marks.includes(i)
            if (done && voids.includes(i))
              return {
                style: 'rift' + (hit === i ? ' hit' : ''),
                label: 'anomaly',
                content: (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M5 1h6v2h2v2h2v6h-2v2h-2v2H5v-2h6v-2h2V5h-2V3H5v2H3v6H1V5h2V3h2zM6 5h5v6H5V7h2v2h2V7H6z"
                    />
                  </svg>
                ),
              }
            if (flagged)
              return {
                style: 'charted',
                label: done ? 'false beacon' : 'beacon',
                content: done ? (
                  '×'
                ) : (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path fill="#ffe790" d="M7 1h2v3h2v2h3v2h-3v2H9v4H7v-4H5V8H2V6h3V4h2z" />
                    <path fill="white" d="M6 5h4v4H6z" />
                  </svg>
                ),
              }
            if (!open.includes(i)) return { style: 'unseen', label: 'unexplored', content: null }
            const n = adjacent(i, voids)
            return { style: 'scanned n' + n, label: n + ' adjacent', content: n || '' }
          }}
        />
      </div>
      <div className="controls">
        <button
          className="raised primary"
          aria-pressed={marking}
          disabled={done}
          onClick={() => mode(!marking)}
        >
          {marking ? 'Mode · Mark' : 'Mode · Scan'}
        </button>
        <button
          className="raised"
          onClick={() => {
            set(fresh(best))
            mode(false)
          }}
        >
          New field
        </button>
      </div>
      <p className="hint">
        Scan every safe star. Numbers count anomalies in all 8 directions. Mark with F, right-click
        or Mark mode.
      </p>
    </Game>
  )
}
