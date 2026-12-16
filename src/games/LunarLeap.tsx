import { useEffect, useRef, useState } from 'react'
import { planet, renderPlanet, width, height } from '../planets'
import { paintSprite } from '../icons'
import { Game, usePlaying, useSave, beep, seeded, type Props } from './arcade'
import './lunar.css'

const worlds = [1998, 8216, 3105, 7354, 6479, 1693]
const gravity = [510, 410, 540, 440, 565, 590]
const fresh = () => ({ stage: 0, lives: 3, score: 0, best: 0, won: false })
const spawn = () => ({
  x: 22,
  y: 124,
  vx: 0,
  vy: 0,
  grace: 0.1,
  clock: 0,
  face: 1,
  taken: [] as number[],
})

function layout(stage: number) {
  const rand = seeded(worlds[stage])
  let x = 0
  const ledges = Array.from({ length: 10 + stage }, (_, i) => {
    const w = i === 0 || i === 9 + stage ? 68 : 44 + Math.floor(rand() * 20)
    const y = i === 0 ? 124 : Math.round(110 + Math.sin(i * 1.3) * 16 + rand() * 8)
    const ledge = {
      x,
      y,
      w,
      gem: i === 2 || i === 5 || i === 8,
      danger: i > 0 && i < 9 + stage && (i === 4 || i === 7 || i > 9),
    }
    x += w + 18 + Math.round(rand() * 12)
    return ledge
  })
  return ledges
}

type Controls = { left: boolean; right: boolean; jump: number }
const released = (): Controls => ({ left: false, right: false, jump: 0 })
type Player = ReturnType<typeof spawn>
type Ledges = ReturnType<typeof layout>
const orb = (t: number, i: number) => Math.round(18 + 17 * Math.sin(t * 2.7 + i))

function advance(p: Player, keys: Controls, ledges: Ledges, stage: number, dt: number) {
  const end = ledges.at(-1)!
  p.clock += dt
  if (keys.jump > 0 && p.grace > 0) {
    p.vy = -218
    p.grace = 0
    keys.jump = 0
    beep(540)
  }
  keys.jump -= dt
  p.grace -= dt
  const dir = Number(keys.right) - Number(keys.left)
  if (dir) p.face = dir
  p.vx += (dir * 100 - p.vx) * Math.min(1, dt * 18)
  p.x = Math.max(7, Math.min(end.x + end.w - 7, p.x + p.vx * dt))
  const last = p.y
  p.vy += gravity[stage] * dt
  p.y += p.vy * dt
  for (const [i, l] of ledges.entries()) {
    if (p.x < l.x - 4 || p.x > l.x + l.w + 4) continue
    if (p.vy >= 0 && last <= l.y && p.y >= l.y) {
      p.y = l.y
      p.vy = 0
      p.grace = 0.09
    }
    if (Math.abs(p.x - (l.x + l.w / 2)) < 11) {
      if (l.gem && Math.abs(p.y - l.y + 9) < 15 && !p.taken.includes(i)) {
        p.taken.push(i)
        beep(700 + 80 * p.taken.length)
      }
      if (l.danger && Math.abs(p.y - 8 - (l.y - orb(p.clock, i))) < 10) return 'lost'
    }
  }
  if (p.y > height + 16) return 'lost'
  if (p.x > end.x + 24 && p.taken.length === 3 && p.y === end.y) return 'goal'
}

function paint(
  ctx: CanvasRenderingContext2D,
  p: Player,
  ledges: Ledges,
  sky: HTMLCanvasElement,
  stage: number,
) {
  const end = ledges.at(-1)!
  const camera = Math.min(end.x + end.w - width, Math.max(0, Math.floor(p.x - 91)))
  ctx.drawImage(sky, 0, 0)
  ctx.fillStyle = '#15112c44'
  ctx.fillRect(0, 0, width, height)
  ctx.save()
  ctx.translate(-camera, 0)
  for (const [i, l] of ledges.entries()) {
    if (l.x + l.w < camera || l.x > camera + width) continue
    const x = Math.round(l.x + l.w / 2)
    ctx.fillStyle = '#100e27'
    ctx.fillRect(l.x, l.y, l.w, 10)
    ctx.fillStyle = '#403554'
    ctx.fillRect(l.x + 2, l.y + 3, l.w - 4, 5)
    ctx.fillStyle = ['#83f9bd', '#aff7ff', '#ffda7a', '#ffaafa', '#ffb48b', '#ff865e'][stage]
    ctx.fillRect(l.x, l.y, l.w, 2)
    for (let k = 3; k < l.w - 4; k += 8) ctx.fillRect(l.x + k, l.y + 4, 3, 1)
    if (l.gem && !p.taken.includes(i)) {
      const y = l.y - 18 + Math.round(2 * Math.sin(p.clock * 4))
      for (let dy = -6; dy <= 6; dy++) {
        const w = Math.floor((6 - Math.abs(dy)) * 0.8)
        ctx.fillStyle = '#5b3044'
        ctx.fillRect(x - w - 1, y + dy, 2 * w + 3, 1)
        ctx.fillStyle = dy <= 0 ? '#fffbc4' : '#ffb533'
        ctx.fillRect(x - w, y + dy, 2 * w + 1, 1)
      }
    }
    if (l.danger) {
      const y = l.y - orb(p.clock, i)
      ctx.fillStyle = '#430e38'
      ctx.fillRect(x - 6, y - 6, 13, 13)
      ctx.fillStyle = '#ff335f'
      ctx.fillRect(x - 5, y - 5, 11, 11)
      ctx.fillStyle = '#ffe6c7'
      ctx.fillRect(x - 3, y - 2, 7, 2)
    }
  }
  ctx.fillStyle = '#1c1b3f'
  ctx.fillRect(end.x + 26, end.y - 29, 20, 29)
  ctx.fillStyle = p.taken.length === 3 ? '#77ffd0' : '#ba8bef'
  ctx.fillRect(end.x + 28, end.y - 27, 16, 27)
  ctx.fillStyle = '#312851'
  ctx.fillRect(end.x + 30, end.y - 25, 12, 25)
  for (let i = 0; i < p.taken.length; i++) {
    ctx.fillStyle = '#ffdd77'
    ctx.fillRect(end.x + 30 + 5 * i, end.y - 32, 3, 3)
  }
  ctx.translate(Math.round(p.x), Math.round(p.y))
  ctx.scale(-p.face, 1)
  ctx.translate(
    -8,
    -16 + (p.grace > 0 && Math.abs(p.vx) > 10 ? Math.round(Math.sin(p.clock * 24)) : 0),
  )
  paintSprite(ctx, 'pip')
  ctx.restore()
}

export default function LunarLeap({ active }: Props) {
  const [save, set] = useSave('lunar', fresh)
  const [ready, run] = useState(false)
  const [count, collect] = useState(0)
  const { stage, lives, won, score, best } = save
  const player = useRef(spawn())
  const keys = useRef(released())
  const canvas = useRef<HTMLCanvasElement>(null)
  const awake = usePlaying(active)
  const playing = awake && ready && !won && lives > 0
  const world = planet(worlds[stage])
  function play() {
    if (!lives || won) set({ ...fresh(), best })
    run(true)
  }
  useEffect(() => {
    keys.current = released()
    const ledges = layout(stage)
    const ctx = canvas.current!.getContext('2d')!
    const sky = document.createElement('canvas')
    sky.width = width
    sky.height = height
    renderPlanet(sky, planet(worlds[stage]), 'Surface')
    const p = player.current
    paint(ctx, p, ledges, sky, stage)
    if (!playing) return
    let last = performance.now(),
      frame = 0
    function loop(now: number) {
      let elapsed = Math.min(0.06, (now - last) / 1000)
      last = now
      const before = p.taken.length
      while (elapsed > 0) {
        const dt = Math.min(elapsed, 1 / 120)
        const result = advance(p, keys.current, ledges, stage, dt)
        elapsed -= dt
        if (result) {
          const win = result === 'goal',
            total = score + (win ? 300 : 0)
          const done = win && stage === worlds.length - 1
          set({
            stage: win && !done ? stage + 1 : stage,
            lives: lives - (win ? 0 : 1),
            score: total,
            best: Math.max(best, total),
            won: done,
          })
          beep(win ? 950 : 108)
          player.current = spawn()
          collect(0)
          run(false)
          return
        }
      }
      if (before !== p.taken.length) collect(p.taken.length)
      paint(ctx, p, ledges, sky, stage)
      frame = requestAnimationFrame(loop)
    }
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const pressed = e.type === 'keydown'
      if (e.key === 'ArrowLeft') keys.current.left = pressed
      else if (e.key === 'ArrowRight') keys.current.right = pressed
      else if (e.key === 'ArrowUp' || e.key === ' ') {
        if (pressed && !e.repeat) keys.current.jump = 0.13
      } else if (e.key.toLowerCase() === 'p' && pressed) run(false)
      else return
      e.preventDefault()
    }
    const pause = () => run(false)
    window.addEventListener('blur', pause)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('blur', pause)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
    }
  }, [playing, stage, lives, score, best, set])
  return (
    <Game name="Lunar Leap" stats={'Best ' + best}>
      <div className="stats">
        <span>
          {stage + 1}/6 · {world.name}
        </span>
        <span>
          ♥ {lives} · ◆ {count}/3
        </span>
      </div>
      <div className="play-area">
        <canvas
          ref={canvas}
          width={width}
          height={height}
          className="stage"
          aria-label="Pip’s lunar crossing"
        />
        {!ready && (
          <div className="veil">
            <strong>{won ? 'All worlds clear' : !lives ? 'Game over' : world.climate.name}</strong>
            <button className="raised primary" onClick={play}>
              {won || !lives ? 'Play again' : player.current.clock ? 'Resume' : 'Play'}
            </button>
          </div>
        )}
      </div>
      <div className="stats">
        <span>Gravity {(gravity[stage] / 510).toFixed(2)} g</span>
        <span>Score {score + count * 100}</span>
        <button className="raised" disabled={!playing} onClick={() => run(false)}>
          Pause
        </button>
      </div>
      <div className="controls">
        {(['left', 'right'] as const).map((dir) => (
          <button
            key={dir}
            className="raised"
            disabled={!playing}
            aria-label={dir}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              keys.current[dir] = true
            }}
            onLostPointerCapture={() => (keys.current[dir] = false)}
            onContextMenu={(e) => e.preventDefault()}
          >
            {dir === 'left' ? '◀' : '▶'}
          </button>
        ))}
        <button
          className="raised primary"
          disabled={!playing}
          onPointerDown={() => (keys.current.jump = 0.13)}
          onClick={(e) => {
            if (e.detail === 0) keys.current.jump = 0.13
          }}
        >
          Jump
        </button>
      </div>
      <p className="hint">
        Collect three crystals to open the gate. Avoid red drones. Hold ← or → and jump with Space.
      </p>
    </Game>
  )
}
