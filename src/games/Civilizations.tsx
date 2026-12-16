import { useLayoutEffect, useRef, useState } from 'react'
import { Game, usePlaying, useSave, useTick, beep, seeded, type Props } from './arcade'
import './civs.css'

const W = 24,
  H = 14
const choices = ['Heat', 'Water', 'Minerals', 'Uplift']
const goal = 320
const fresh = (seed = 1998, best = 0) => ({
  seed,
  best,
  year: 0,
  sandbox: false,
  params: [50, 46, 55, 24],
  people: Array<number>(W * H).fill(0),
  log: 'The first settlers arrive in year 1.',
})
type World = ReturnType<typeof fresh>
function neighbours(i: number) {
  return [i % W ? i - 1 : -1, i % W < W - 1 ? i + 1 : -1, i - W, i + W].filter(
    (n) => n >= 0 && n < W * H,
  )
}
const nearby = Array.from({ length: W * H }, (_, i) => neighbours(i))
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

function geography({ year, params, seed }: World) {
  const [heat, sea, minerals, uplift] = params
  const rng = seeded(seed)
  const phase = rng() * 10
  const heights = nearby.map((_, i) => {
    const x = i % W,
      y = Math.floor(i / W)
    const hills =
      Math.sin(x * 0.53 + phase) +
      Math.cos(y * 0.77 - phase) +
      Math.cos(x * 0.28 + y * 0.56 + phase * 4)
    const change = uplift * 0.19 * Math.sin(x * 0.32 - y * 0.84 + year * 0.13)
    return Math.round(51 + 15 * hills + change + (rng() - 0.5) * 11)
  })
  return heights.map((h, i) => {
    const warmth =
      heat +
      14 -
      Math.abs(Math.floor(i / W) - 6) * 4.5 -
      Math.max(0, h - 60) * 0.45 +
      Math.sin(year * 0.28) * 5
    const coast = nearby[i].some((n) => heights[n] < sea)
    const ore = rng() * 120 < minerals
    const kind: keyof typeof colors =
      h < sea
        ? h < sea - 9
          ? 'ocean'
          : 'shoal'
        : warmth < 17
          ? 'ice'
          : h > 84
            ? 'peak'
            : warmth > 72
              ? 'sand'
              : coast
                ? 'grove'
                : 'grass'
    const capacity =
      kind === 'grass' ? 16 : kind === 'grove' ? 26 : kind === 'sand' ? 4 : kind === 'peak' ? 3 : 0
    return { kind, ore, capacity }
  })
}

function advance(w: World) {
  const land = geography(w)
  const people = w.people.slice()
  const rand = seeded(w.seed + w.year * 131)
  if (!w.year) {
    const sites = land
      .map((tile, i) => ({ i, quality: tile.capacity + rand() * 20 }))
      .filter((t) => land[t.i].capacity > 0)
    sites.sort((a, b) => b.quality - a.quality)
    for (const site of sites.slice(0, 4)) people[site.i] = 7
  }
  let trade = 0,
    migrants = 0,
    abandoned = 0
  const next = people.map((count, i) => {
    if (!count) return 0
    const tile = land[i]
    const commerce = nearby[i].some((n) => people[n] > 0 && land[n].ore !== tile.ore)
    if (commerce) trade++
    const limit = tile.capacity + (tile.capacity && commerce ? 6 : 0)
    if (count > limit) return Math.max(0, count - Math.ceil((count - limit) * 0.45))
    const growth = tile.ore || commerce ? 2 : 1
    return Math.min(count + growth, limit)
  })
  for (const [i, count] of people.entries()) {
    if (!count) continue
    if (count >= 10 || count > land[i].capacity) {
      const options = nearby[i].filter((n) => land[n].capacity > next[n] + 2)
      const to = options[Math.floor(rand() * options.length)]
      if (to !== undefined) {
        const moving = Math.min(next[i], 3)
        next[i] -= moving
        next[to] += moving
        migrants += moving
      }
    }
    if (!next[i]) abandoned++
  }
  const population = sum(next)
  const log = abandoned
    ? abandoned + ' settlements lost · ' + migrants + ' moved'
    : migrants + ' migrated · ' + trade + ' trading villages'
  return { ...w, people: next, year: w.year + 1, log, best: Math.max(w.best, population) }
}

const colors = {
  ocean: '#203768',
  shoal: '#397fc2',
  grass: '#65a65b',
  grove: '#328456',
  peak: '#857e91',
  sand: '#e8ad5a',
  ice: '#bedef3',
}
function draw(canvas: HTMLCanvasElement, w: World) {
  const ctx = canvas.getContext('2d')!
  const rng = seeded(w.seed)
  const square = (x: number, y: number, a: number, b: number, c: string) => {
    ctx.fillStyle = c
    ctx.fillRect(x, y, a, b)
  }
  geography(w).forEach(({ kind, ore, capacity }, i) => {
    const x = (i % W) * 10,
      y = Math.floor(i / W) * 10
    const base = colors[kind]
    square(x, y, 10, 10, base)
    for (let j = 0; j < 5; j++)
      square(x + Math.floor(rng() * 8), y + Math.floor(rng() * 9), 2, 1, '#10112a30')
    if (!capacity) square(x + 3, y + 4, 4, 1, '#afffff55')
    if (kind === 'grove') {
      square(x + 4, y + 2, 2, 6, '#14433d')
      square(x + 2, y + 4, 6, 2, '#16483b')
      square(x + 3, y + 2, 3, 2, '#8fd662')
    }
    if (kind === 'peak')
      for (let dy = 0; dy < 5; dy++)
        square(x + 4 - dy, y + 2 + dy, 1 + 2 * dy, 1, dy < 2 ? '#e6f7ff' : '#4a4164')
    if (capacity && ore) square(x + 1, y + 1, 2, 2, '#ffe077')
    if (w.people[i]) {
      const large = w.people[i] >= 12
      square(x + 2, y + 3, 7, 6, '#35213f')
      square(x + 3, y + 4, 5, 4, '#ffdfa6')
      square(x + 5, y + 6, 2, 2, '#582744')
      square(x + 2, y + 3, 7, 2, large ? '#e64166' : '#e07938')
      square(x + 4, y + 2, 3, 1, '#ff836a')
      if (large) {
        square(x + 7, y, 1, 4, '#30172e')
        square(x + 8, y, 2, 2, '#ffdfa3')
      }
    }
  })
}

export default function Civilizations({ active }: Props) {
  const [world, set] = useSave('civs', () => fresh())
  const [running, run] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const awake = usePlaying(active)
  const population = sum(world.people)
  const lost = world.year > 0 && !population
  const won = population >= goal
  const finished = lost || (!world.sandbox && (won || world.year >= 80))
  const step = () => {
    const updated = advance(world)
    const next = sum(updated.people)
    if (!next || (!world.sandbox && (next >= goal || updated.year >= 80))) {
      run(false)
      beep(next >= goal ? 880 : 140)
    }
    set(updated)
  }
  useTick(step, awake && running && !finished ? 740 : null)
  useLayoutEffect(() => draw(canvas.current!, world), [world])
  return (
    <Game name="Little Civilizations" stats={'Peak ' + world.best}>
      <div className="stats">
        <span>
          Year {world.year}
          {!world.sandbox && '/80'}
        </span>
        <span>
          People {population}
          {!world.sandbox && '/' + goal}
        </span>
      </div>
      <div className="play-area">
        <canvas
          className="stage"
          width={240}
          height={140}
          ref={canvas}
          aria-label="Settlement map"
        />
        {finished && (
          <div className="veil">
            <strong>{won ? 'A thriving world' : lost ? 'Settlements lost' : 'Year 80'}</strong>
            {!lost && (
              <button
                className="raised primary"
                onClick={() => {
                  set({ ...world, sandbox: true })
                  run(true)
                }}
              >
                Keep simulating
              </button>
            )}
          </div>
        )}
      </div>
      <div className="world-panel">
        <div className="civ-sliders">
          {choices.map((name, i) => (
            <label key={name}>
              {name} {world.params[i]}
              <input
                type="range"
                min={0}
                max={100}
                disabled={finished}
                value={world.params[i]}
                aria-label={name}
                onChange={(e) => {
                  const params = world.params.slice()
                  params[i] = Number(e.target.value)
                  set({ ...world, params })
                }}
              />
            </label>
          ))}
        </div>
        <div className="hint" role="status">
          {world.log}
        </div>
      </div>
      <div className="controls">
        <button
          className="raised primary"
          disabled={finished}
          onClick={() => {
            run(!running)
            beep(480)
          }}
        >
          {running ? 'Pause' : 'Run'}
        </button>
        <button
          className="raised"
          disabled={running || finished}
          onClick={() => {
            step()
            beep(392)
          }}
        >
          +1 year
        </button>
        <button
          className="raised"
          onClick={() => {
            run(false)
            set(fresh(world.seed + 7919, world.best))
          }}
        >
          New world
        </button>
      </div>
      <p className="hint">
        {world.sandbox ? 'Free play.' : 'Reach 320 people by year 80.'} Coasts feed villages. Gold
        tiles trade with their neighbors.
      </p>
    </Game>
  )
}
