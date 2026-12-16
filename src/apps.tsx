import { lazy, useState } from 'react'
import { Workshop } from './Workshop'
import { Bio, github, Library, Notebook } from './pages'
import { Icon } from './icons'
import { usePrefs, chime } from './prefs'

const launchers = {
  about: 'About Me',
  notebook: 'Notebook',
  workshop: 'Workshop',
  gallery: 'Gallery',
  library: 'Library',
  lightbound: 'LightBound',
  hash: 'react-hash',
  nativeHash: 'react-native-hash',
  settings: 'Settings',
}
export const launcherIds = Object.keys(launchers) as (keyof typeof launchers)[]

// Coordinates in the original 1672 × 941 wallpaper, before the cover crop.
export const visitors = {
  nova: { name: 'Nova', x: 604, y: 118 },
  pip: { name: 'Pip', x: 362, y: 750 },
  orbit: { name: 'Cosmo', x: 1345, y: 332 },
  echo: { name: 'Echo', x: 564, y: 672 },
  bolt: { name: 'Bolt', x: 1504, y: 694 },
}
export type Visitor = keyof typeof visitors
export const titles = {
  ...launchers,
  ...(Object.fromEntries(Object.entries(visitors).map(([id, v]) => [id, v.name])) as Record<
    Visitor,
    string
  >),
}
export type App = keyof typeof titles

function About() {
  const [secret, setSecret] = useState(false)
  return (
    <div className="about">
      <div className="portrait">
        <button
          className="photo inset"
          aria-label="Ask the frog"
          onClick={() => {
            setSecret(!secret)
            chime(784)
          }}
        >
          <img alt="A green frog gazing at the stars" src="/frog.png" />
        </button>
        <a className="raised link" href={github} target="_blank" rel="noopener noreferrer">
          <Icon name="github" size={19} />
          GitHub <span aria-hidden>↗</span>
        </a>
      </div>
      <Bio />
      <div className="status inset" aria-live="polite">
        {secret ? (
          <>
            <Icon name="star" size={18} /> Computer science is philosophy written in mathematical
            symbols.
          </>
        ) : (
          <>
            <i />
            Open to interesting collaborations
          </>
        )}
      </div>
    </div>
  )
}

const pictures = [
  { src: '/galaxy.png', name: 'Spiral galaxy', caption: 'Desktop wallpaper' },
  { src: '/frog.png', name: 'Stargazer', caption: 'Desktop portrait' },
]
function Gallery() {
  const [index, setIndex] = useState(0)
  const { src, name, caption } = pictures[index]
  return (
    <div className="pane collection">
      <img className="inset" alt={name} src={src} />
      <div className="toolbar">
        <button
          className="raised"
          aria-label="Previous image"
          onClick={() => setIndex((index + pictures.length - 1) % pictures.length)}
        >
          ◀
        </button>
        <span>
          {name} · {caption}
        </span>
        <button
          className="raised"
          aria-label="Next image"
          onClick={() => setIndex((index + 1) % pictures.length)}
        >
          ▶
        </button>
      </div>
    </div>
  )
}

export function unlocked(ids: string[]) {
  return Object.keys(visitors).every((id) => ids.includes(id))
}
function Settings() {
  const { theme, sound, toggle, setTheme, discoveries } = usePrefs()
  const themes = ['Galaxy', 'Moonlight', 'Amber', 'Solid']
  if (unlocked(discoveries)) themes.push('Aurora')
  return (
    <div className="pane">
      <h2>Desktop settings</h2>
      <fieldset>
        <legend>Wallpaper</legend>
        {themes.map((name, i) => (
          <label key={name}>
            <input type="radio" name="theme" checked={i === theme} onChange={() => setTheme(i)} />{' '}
            {name}
          </label>
        ))}
      </fieldset>
      <label>
        <input type="checkbox" checked={sound} onChange={toggle} /> Sound effects
      </label>
    </div>
  )
}

function LightBound() {
  return <iframe title="LightBound" src="/LB/" allowFullScreen />
}

const descriptions = {
  hash: 'React hooks for hashing, authentication, encryption, and digital signatures. The dependency-free JavaScript core also works without React.',
  nativeHash:
    'Hash text, bytes, files, and folders in React Native. The same functions and hooks work on Android, iOS, and Expo Go.',
}

function Repository({ id }: { id: keyof typeof descriptions }) {
  const name = titles[id]
  return (
    <div className="pane repository">
      <Icon name={id} size={64} />
      <div>
        <h2>{name}</h2>
        <p>{descriptions[id]}</p>
        <a
          className="raised link"
          href={github + '/' + name}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon name="github" size={19} />
          View on GitHub <span aria-hidden>↗</span>
        </a>
      </div>
    </div>
  )
}

export const apps = {
  about: About,
  notebook: Notebook,
  gallery: Gallery,
  library: Library,
  workshop: Workshop,
  lightbound: LightBound,
  hash: () => <Repository id="hash" />,
  nativeHash: () => <Repository id="nativeHash" />,
  settings: Settings,
  nova: lazy(() => import('./games/Starfall')),
  pip: lazy(() => import('./games/LunarLeap')),
  orbit: lazy(() => import('./games/Civilizations')),
  echo: lazy(() => import('./games/VoidSweeper')),
  bolt: lazy(() => import('./games/CircuitBreaker')),
}
