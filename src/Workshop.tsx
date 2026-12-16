import { useLayoutEffect, useRef, useState } from 'react'
import { height, nextPlanet, planet, renderPlanet, width } from './planets'

const views = ['Orbit', 'Surface'] as const

export function Workshop() {
  const [seeds, setSeeds] = useState([1998])
  const [view, setView] = useState<(typeof views)[number]>('Orbit')
  const ref = useRef<HTMLCanvasElement>(null)
  const seed = seeds.at(-1)!
  const world = planet(seed)
  useLayoutEffect(() => renderPlanet(ref.current!, planet(seed), view), [seed, view])

  function save() {
    const output = document.createElement('canvas')
    output.width = width * 4
    output.height = height * 4
    const ctx = output.getContext('2d')!
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(ref.current!, 0, 0, output.width, output.height)
    const link = document.createElement('a')
    link.download = 'world-' + seed + '.png'
    link.href = output.toDataURL()
    link.click()
  }
  return (
    <div className="pane planets">
      <div className="planet-head">
        <div aria-live="polite">
          <h2>
            {world.name} <small>#{seed}</small>
          </h2>
          <div className="biome">{world.climate.name}</div>
        </div>
        <div className="views" role="group" aria-label="Planet view">
          {views.map((mode) => (
            <button
              className="raised"
              key={mode}
              aria-pressed={view === mode}
              onClick={() => setView(mode)}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>
      <canvas
        className="inset"
        ref={ref}
        width={width}
        height={height}
        aria-label={view + ' view of ' + world.name + ' — ' + world.climate.name}
      />
      <div className="planet-actions">
        <button
          className="raised"
          title="Previous planet"
          aria-label="Previous planet"
          disabled={seeds.length === 1}
          onClick={() => setSeeds(seeds.slice(0, -1))}
        >
          ◀
        </button>
        <button className="raised generate" onClick={() => setSeeds([...seeds, nextPlanet(seed)])}>
          Generate
        </button>
        <button className="raised" onClick={save}>
          Save PNG
        </button>
      </div>
    </div>
  )
}
