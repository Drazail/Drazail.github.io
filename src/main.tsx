import { Suspense, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-10/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import { apps, launcherIds, titles, visitors, unlocked, type App, type Visitor } from './apps'
import { github, home, library, links, notebook, pageAt, setMetadata, type Page } from './pages'
import { Icon } from './icons'
import { chime, usePrefs } from './prefs'
import './desktop.css'

function Clock() {
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <time title={time.toLocaleDateString('en-US', { dateStyle: 'full' })}>
      {time.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
    </time>
  )
}

function Boot({ done }: { done: () => void }) {
  useEffect(() => {
    const timer = setTimeout(done, 1650)
    window.addEventListener('keydown', done)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', done)
    }
  }, [done])
  return (
    <button className="boot" onClick={done} aria-label="Skip boot sequence">
      <img src="/frog.png" alt="" />
      <strong>Drazail</strong>
      <span>
        Starting desktop<span className="dots">...</span>
      </span>
      <span className="meter inset" />
      <small>Press any key or tap to skip</small>
    </button>
  )
}

type WindowProps = {
  id: App
  note: Page
  layer: number
  active: boolean
  menu: boolean
  focus: () => void
  hide: () => void
  close: () => void
}
function WindowFrame({ id, note, layer, active, menu, focus, hide, close }: WindowProps) {
  const [full, setFull] = useState(false)
  const [pos, setPos] = useState<{ left: number; top: number }>()
  const drag = useRef({ x: 0, y: 0 })
  const ref = useRef<HTMLElement>(null)
  const Contents = apps[id]
  useEffect(() => {
    function reset() {
      setPos(undefined)
    }
    window.addEventListener('resize', reset)
    return () => window.removeEventListener('resize', reset)
  }, [])
  function start(e: PointerEvent<HTMLElement>) {
    if (
      full ||
      e.button !== 0 ||
      (e.target as HTMLElement).closest('button') ||
      window.matchMedia('(max-width:760px),(max-height:500px)').matches
    )
      return
    const box = ref.current!.getBoundingClientRect()
    drag.current = { x: e.clientX - box.left, y: e.clientY - box.top }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent<HTMLElement>) {
    if (full || !e.currentTarget.hasPointerCapture(e.pointerId)) return
    const box = ref.current!
    const area = box.parentElement!
    setPos({
      left: Math.max(0, Math.min(area.clientWidth - box.offsetWidth, e.clientX - drag.current.x)),
      top: Math.max(0, Math.min(area.clientHeight - box.offsetHeight, e.clientY - drag.current.y)),
    })
  }
  const maximize = () => setFull(!full)
  return (
    <section
      className={['frame', active ? 'active' : '', full ? 'full' : '', pos ? 'moved' : ''].join(
        ' ',
      )}
      ref={ref}
      data-app={id}
      data-visitor={id in visitors || undefined}
      aria-label={titles[id]}
      role="dialog"
      hidden={layer < 0}
      style={{ zIndex: layer + 1, ...(!full && pos) }}
      onPointerDown={focus}
      onFocus={focus}
    >
      <header
        onPointerDown={start}
        onPointerMove={move}
        onDoubleClick={(e) => {
          if (!(e.target as HTMLElement).closest('button')) maximize()
        }}
      >
        <Icon name={id} size={22} />
        <b>{titles[id]}</b>
        <button aria-label="Minimize" onClick={hide}>
          <span className="minus" />
        </button>
        <button className="max" aria-label={full ? 'Restore' : 'Maximize'} onClick={maximize}>
          <span className={full ? 'restore' : 'square'} />
        </button>
        <button className="close" aria-label="Close" onClick={close}>
          <span />
        </button>
      </header>
      <div className="interior">
        <Suspense fallback={<div className="pane">Loading…</div>}>
          <Contents page={note} active={active && !menu} />
        </Suspense>
      </div>
    </section>
  )
}

const visitorIds = Object.keys(visitors) as Visitor[]
const skipMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const initial = pageAt(location.pathname)
const initialWindows = initial === home ? [] : [initial.app]
const shortcuts: Partial<Record<App, string>> = { ...links, lightbound: '/LB/' }
function Desktop() {
  const [boot, setBoot] = useState(!skipMotion && initial === home)
  const [menu, setMenu] = useState(false)
  const [revealed, setRevealed] = useState<Visitor>()
  const touch = useRef(false)
  const [opened, setOpened] = useState<App[]>(initialWindows)
  const [stack, setStack] = useState<App[]>(initialWindows)
  const [note, setNote] = useState<Page>(initial.app === 'notebook' ? initial : notebook)
  const { theme, sound, toggle, discoveries, discover } = usePrefs()
  const [reward, showReward] = useState(false)
  useEffect(() => {
    if (!reward) return
    const timer = window.setTimeout(() => showReward(false), 4500)
    return () => clearTimeout(timer)
  }, [reward])
  const active = stack.at(-1)
  const current = active === 'notebook' ? note : active === 'library' ? library : home
  useEffect(() => {
    setMetadata(document, current)
    if (pageAt(location.pathname) !== current) history.pushState(null, '', current.path)
  }, [current])
  const finish = useRef(() => setBoot(false)).current
  function focus(id: App) {
    setStack((old) => (old.at(-1) === id ? old : [...old.filter((x) => x !== id), id]))
  }
  function open(id: App) {
    if (id in visitors && !discoveries.includes(id)) {
      discover(id)
      if (unlocked([...discoveries, id])) showReward(true)
    }
    setMenu(false)
    setRevealed(undefined)
    setOpened((old) => (old.includes(id) ? old : [...old, id]))
    focus(id)
    chime()
  }
  function hide(id: App) {
    setStack((old) => old.filter((x) => x !== id))
    chime(330)
  }
  function close(id: App) {
    hide(id)
    setOpened((old) => old.filter((x) => x !== id))
  }
  function navigate(page: Page) {
    if (page.app === 'notebook') setNote(page)
    open(page.app)
  }
  useEffect(() => {
    function restore() {
      const page = pageAt(location.pathname)
      if (page === home) {
        setStack([])
        setMenu(false)
      } else navigate(page)
    }
    function key(e: KeyboardEvent) {
      if (boot || e.key !== 'Escape') return
      if (revealed) setRevealed(undefined)
      else if (menu) setMenu(false)
      else if (active) hide(active)
    }
    window.addEventListener('keydown', key)
    window.addEventListener('popstate', restore)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('popstate', restore)
    }
  })
  const shortcut = (id: App) => {
    const label = (
      <>
        <Icon name={id} size={48} />
        <span>{titles[id]}</span>
      </>
    )
    const path = shortcuts[id]
    return path ? (
      <a key={id} href={path} data-route>
        {label}
      </a>
    ) : (
      <button key={id} data-shortcut={id} onClick={() => open(id)}>
        {label}
      </button>
    )
  }
  const folio = (
    <a
      href="/folio/"
      data-shortcut="folio"
      onClick={() => setMenu(false)}
      target="_blank"
      rel="noopener noreferrer"
    >
      <Icon name="folio" size={48} />
      <span>Folio</span>
    </a>
  )
  const git = (
    <a href={github} onClick={() => setMenu(false)} target="_blank" rel="noopener noreferrer">
      <Icon name="github" size={44} />
      <span>GitHub</span>
    </a>
  )
  return (
    <>
      {boot && <Boot done={finish} />}
      <main
        inert={boot}
        onClick={(event) => {
          if (
            event.button !== 0 ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey
          )
            return
          const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-route]')
          if (!link || link.origin !== location.origin) return
          event.preventDefault()
          if (link.pathname === shortcuts.lightbound) open('lightbound')
          else navigate(pageAt(link.pathname))
        }}
        onPointerDown={(e) => {
          touch.current = e.pointerType === 'touch'
          if (!(e.target as Element).closest('.visitor')) setRevealed(undefined)
          if (!(e.target as HTMLElement).closest('.start,.menu')) setMenu(false)
        }}
      >
        <div className={'wallpaper theme' + theme} />
        {reward && (
          <div className="discovery" role="status">
            ✦ Aurora unlocked in Settings
          </div>
        )}
        <div
          className="workspace"
          onDoubleClick={(e) => {
            if (e.currentTarget !== e.target || skipMotion) return
            const star = document.createElement('span')
            star.className = 'shooting-star'
            star.style.left = e.clientX + 'px'
            star.style.top = e.clientY + 'px'
            e.currentTarget.append(star)
            star.addEventListener('animationend', () => star.remove(), { once: true })
            chime(880)
          }}
        >
          <nav aria-label="Desktop shortcuts" className="shortcuts">
            {launcherIds.filter((id) => id !== 'settings').map(shortcut)}
            {folio}
            {git}
          </nav>
          <div className="constellation">
            {visitorIds.map((id) => {
              const { x, y, name } = visitors[id]
              return (
                <button
                  key={id}
                  className="visitor"
                  data-character={id}
                  data-revealed={revealed === id || undefined}
                  style={{ '--x': x / 1672 - 0.5, '--y': y / 941 - 0.5 } as CSSProperties}
                  aria-label={name}
                  aria-haspopup="dialog"
                  onClick={(e) => {
                    if (touch.current && e.detail > 0 && revealed !== id) setRevealed(id)
                    else open(id)
                  }}
                >
                  <Icon name={id} size={48} />
                </button>
              )
            })}
          </div>
          {opened.map((id) => (
            <WindowFrame
              key={id}
              id={id}
              note={note}
              layer={stack.indexOf(id)}
              active={active === id}
              menu={menu}
              focus={() => focus(id)}
              hide={() => hide(id)}
              close={() => close(id)}
            />
          ))}
        </div>
        {menu && (
          <nav className="menu" aria-label="Start menu">
            <strong>Drazail</strong>
            {launcherIds.map(shortcut)}
            {folio}
            {git}
            <hr />
            <button
              onClick={() => {
                setStack([])
                setMenu(false)
              }}
            >
              <Icon name="about" />
              Show desktop
            </button>
            <button
              onClick={() => {
                setMenu(false)
                setBoot(true)
                setOpened([])
                setStack([])
              }}
            >
              <Icon name="star" />
              Replay boot
            </button>
          </nav>
        )}
        <footer>
          <button className="raised start" aria-expanded={menu} onClick={() => setMenu(!menu)}>
            <Icon name="star" size={27} />
            Start
          </button>
          <nav className="tasks" aria-label="Open windows">
            {opened.map((id) => (
              <button
                key={id}
                title={titles[id]}
                aria-label={titles[id]}
                aria-pressed={active === id}
                className="raised"
                onClick={() => (active === id ? hide(id) : open(id))}
              >
                <Icon name={id} size={21} />
                <span>{titles[id]}</span>
              </button>
            ))}
          </nav>
          <div className="tray inset">
            <button title="Settings" aria-label="Settings" onClick={() => open('settings')}>
              <Icon name="settings" size={20} />
            </button>
            <button
              title={sound ? 'Mute' : 'Enable sound'}
              aria-label={sound ? 'Mute' : 'Enable sound'}
              onClick={toggle}
            >
              <Icon name={sound ? 'sound' : 'mute'} size={21} />
            </button>
            <Clock />
          </div>
        </footer>
      </main>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<Desktop />)
