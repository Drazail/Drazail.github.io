import { Game, useSave, beep, seeded } from './arcade'
import { Grid } from './Grid'
import './circuit.css'

const ports = ['north', 'east', 'south', 'west']
const opposite = (d: number) => (d + 2) % 4
const rotate = (mask: number, steps: number) => ((mask << steps) | (mask >> (4 - steps))) & 15
function neighbor(i: number, d: number, n: number) {
  const x = i % n
  return [i - n, x === n - 1 ? -1 : i + 1, i + n, x === 0 ? -1 : i - 1][d]
}
function generate(level: number) {
  const size = Math.min(7, 4 + Math.floor((level - 1) / 3))
  const source = Math.floor(size / 2) * (size + 1)
  const rand = seeded(814 + level * 773)
  const solution = Array<number>(size * size).fill(0)
  // Each new wire links a fresh tile to the existing network.
  const edges: { from: number; to: number; d: number }[] = []
  function expand(from: number) {
    for (let d = 0; d < 4; d++) {
      const to = neighbor(from, d, size)
      if (solution[to] === 0) edges.push({ from, to, d })
    }
  }
  expand(source)
  while (edges.length) {
    const { from, to, d } = edges.splice(Math.floor(rand() * edges.length), 1)[0]
    if (solution[to]) continue
    solution[from] |= 1 << d
    solution[to] |= 1 << opposite(d)
    expand(to)
  }
  const tiles = solution.map((mask) => rotate(mask, Math.floor(rand() * 4)))
  if (tiles.every((mask, i) => mask === solution[i])) tiles[0] = rotate(tiles[0], 1)
  return { size, source, tiles, solution, level, turns: 0 }
}
function connected({ tiles, size, source }: ReturnType<typeof generate>) {
  const powered = new Set([source])
  for (const i of powered) {
    for (let d = 0; d < 4; d++) {
      const j = neighbor(i, d, size)
      if (tiles[i] & (1 << d) && tiles[j] & (1 << opposite(d))) powered.add(j)
    }
  }
  return powered
}

export default function CircuitBreaker() {
  const [game, set] = useSave('circuit', () => generate(1))
  const { tiles, size, level, solution, turns, source } = game
  const live = connected(game)
  const done = live.size === tiles.length
  function turn(i: number, steps: number) {
    if (done) return
    const next = tiles.slice()
    next[i] = steps ? rotate(next[i], steps) : solution[i]
    if (tiles[i] === next[i]) return
    const update = { ...game, tiles: next, turns: turns + (steps ? 1 : 5) }
    set(update)
    beep(connected(update).size === next.length ? 880 : live.has(i) ? 493 : 247)
  }
  function hint() {
    const mismatch = (mask: number, i: number) => mask !== solution[i]
    const i = tiles.findIndex((mask, j) => live.has(j) && mismatch(mask, j))
    turn(i < 0 ? tiles.findIndex(mismatch) : i, 0)
  }
  return (
    <Game name="Circuit Breaker" stats={'Station ' + level}>
      <div className="stats" role="status">
        <span>{done ? 'Power restored!' : live.size + '/' + tiles.length + ' online'}</span>
        <span>
          {turns} {turns === 1 ? 'turn' : 'turns'}
        </span>
      </div>
      <div className="play-area">
        <Grid
          key={level}
          size={size}
          label="Station wiring"
          primary={(i) => turn(i, 1)}
          secondary={(i) => turn(i, 3)}
          cell={(i) => {
            const mask = tiles[i],
              power = live.has(i)
            const ends = ports.filter((_, d) => mask & (1 << d))
            return {
              style: 'wire' + (power ? ' powered' : '') + (source === i ? ' source' : ''),
              label: (source === i ? 'core' : power ? 'online' : 'offline') + ' ' + ends.join(' '),
              content: (
                <svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
                  {ports.map((port, d) =>
                    mask & (1 << d) ? (
                      <g key={port} transform={'rotate(' + 90 * d + ' 10 10)'}>
                        <path d="M7 0h6v11H7z" fill="#0d1322" />
                        <path d="M8 0h4v12H8z" />
                        <path d="M8 0h1v10H8z" fill="#ffffff54" />
                      </g>
                    ) : null,
                  )}
                  {i === source ? (
                    <>
                      <path d="M4 4h12v12H4z" fill="#301d36" />
                      <path d="M10 5h4l-3 4h4l-7 7 1-5H5z" fill="#ffef6f" />
                    </>
                  ) : ends.length === 1 ? (
                    <>
                      <path d="M5 5h10v10H5z" />
                      <path d="M7 7h6v6H7z" fill="#101726" />
                      <path d="M9 9h2v2H9z" />
                    </>
                  ) : (
                    <path d="M8 8h4v4H8z" />
                  )}
                </svg>
              ),
            }
          }}
        />
      </div>
      <div className="controls">
        {done ? (
          <button className="raised primary" onClick={() => set(generate(level + 1))}>
            Next station
          </button>
        ) : (
          <>
            <button className="raised" onClick={hint}>
              Hint (+5)
            </button>
            <button className="raised" onClick={() => set(generate(level))}>
              Reset
            </button>
          </>
        )}
      </div>
      <p className="hint">
        Connect every tile to the gold core. Tap or press Enter to rotate. F or right-click turns
        back.
      </p>
    </Game>
  )
}
