import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { Icon } from './icons'
export const github = 'https://github.com/Drazail'

export function Bio() {
  return (
    <div className="bio">
      <h1>Drazail</h1>
      <div className="role">Systems designer &amp; developer</div>
      <p>
        I build systems that can outlast me. My background is in formal epistemology and
        mathematical computer science.
      </p>
      <p>I also make pottery, take photographs, paint, and occasionally build games.</p>
    </div>
  )
}
// The notes are built into the static site so opening the notebook never needs a GitHub token.
const files = import.meta.glob<string>('../writing-source/posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const notes = Object.entries(files)
  .sort(([a], [b]) => b.localeCompare(a))
  .map(([path, body]) => {
    const filename = path.split('/').pop()!.replace(/\.md$/, '')
    const slug = filename
      .normalize('NFC')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}]+/gu, '-')
      .replace(/^-|-$/g, '')
    return { slug, title: body.match(/^# (.+)$/m)?.[1].trim() || filename, body }
  })
notes.push(
  {
    slug: 'on-building-worlds',
    title: 'On building worlds',
    body: '# On building worlds\n\nWhen I design a system, I start with the world the problem lives in. What belongs in it? What can change? What has to stay true?\n\nIf the pieces fit, I can build tools I hadn’t imagined when I started. Someone else can, too.\n\nI do much the same thing with clay. Before I make an object, I imagine the world it came from.',
  },
  {
    slug: 'my-first-program',
    title: 'My first program',
    body: '# My first program\n\nI think it was the late ’90s. I wrote a little jumping game.\n\nI couldn’t tell you what first drew me to programming. The game stuck with me, though.',
  },
)
export const origin = 'https://drazail.github.io'
export const links = { about: '/', notebook: '/notebook/', library: '/library/' }
export const home = {
  path: links.about,
  app: 'about',
  title: 'Drazail — Systems Designer & Developer',
  description:
    'I’m Drazail, a systems designer and developer. Explore my notes on systems design, formal epistemology, mathematical computer science, and worldbuilding.',
} as const
export const notebook = {
  path: links.notebook,
  app: 'notebook',
  title: 'Notebook — Drazail',
  description:
    'Notes and essays by Drazail on designing software, building worlds, and making things by hand.',
} as const
export const library = {
  path: links.library,
  app: 'library',
  title: 'Questions on systems, knowledge, and language — Drazail',
  description:
    'Questions I keep coming back to in formal epistemology, systems design, and linguistics.',
} as const
const articles = notes.map((note) => {
  const text = note.body
    .replace(/^# .+$/m, '')
    .replace(/<[^>]*>/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*#_]/g, '')
    .trim()
    .split(/\r?\n\r?\n/)[0]
    .replace(/\s+/g, ' ')
  return {
    note,
    path: links.notebook + encodeURIComponent(note.slug) + '/',
    app: 'notebook' as const,
    title: note.title + ' — Drazail',
    description:
      text.length > 160 ? text.slice(0, 157).replace(/\s+\S*$/, '') + '…' : text || note.title,
  }
})
export const pages = [home, notebook, library, ...articles]
export type Page = (typeof pages)[number]
export function pageAt(path: string) {
  const canonical = path.replace(/\/index\.html$/, '/').replace(/\/?$/, '/')
  return pages.find((entry) => entry.path === canonical) ?? home
}
export function Notebook({
  page,
  purifier = DOMPurify,
}: {
  page: Page
  purifier?: typeof DOMPurify
}) {
  if (!('note' in page))
    return (
      <div className="pane">
        <h1>Notes &amp; essays</h1>
        {articles.map(({ note, path }) => (
          <a key={path} className="row" href={path} data-route>
            <Icon name="notebook" />
            {note.title}
          </a>
        ))}
      </div>
    )
  const html = purifier.sanitize(marked.parse(page.note.body, { async: false }), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'video', 'audio'],
    FORBID_ATTR: ['style', 'class', 'id', 'name'],
  })
  return (
    <div className="pane" key={page.path}>
      <a className="raised" href={links.notebook} data-route>
        ← All notes
      </a>
      <article>
        {!/^# .+$/m.test(page.note.body) && <h1>{page.note.title}</h1>}
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </article>
    </div>
  )
}

export function Library() {
  return (
    <div className="pane">
      <h1>Questions I keep coming back to</h1>
      <p>
        My background is in computer science, mathematics, and philosophy. These are a few threads I
        follow across all three.
      </p>
      {[
        [
          'Formal epistemology',
          'How do we decide which beliefs can coexist? What happens when each small piece makes sense, but the pieces won’t fit together?',
        ],
        [
          'Systems design',
          'If everyone who built a system walked away, could another team understand it, change it, and keep it running?',
        ],
        [
          'Linguistics',
          'How much of what we understand comes from the words themselves, and how much comes from the world we assume we share?',
        ],
      ].map(([topic, details]) => (
        <details key={topic}>
          <summary>{topic}</summary>
          <p>{details}</p>
        </details>
      ))}
    </div>
  )
}

// Build-time reader for visitors without scripting. React replaces it with the
// same content in a desktop window when the interactive client starts.
export function Reader({ page, purifier }: { page: Page; purifier: typeof DOMPurify }) {
  return (
    <main className="reader">
      <nav aria-label="Site">
        <a href={links.about}>Drazail</a>
        <a href={links.notebook}>Notebook</a>
        <a href={links.library}>Library</a>
        <a href="/LB/">LightBound</a>
        <a href="/folio/">Folio</a>
        <a href={github}>GitHub</a>
      </nav>
      {page.app === 'about' && <Bio />}
      {page.app === 'library' && <Library />}
      {page.app === 'notebook' && <Notebook page={page} purifier={purifier} />}
    </main>
  )
}

// Set the same metadata in built HTML and after navigating in the desktop.
export function setMetadata(doc: Document, page: Page) {
  const url = origin + page.path
  const image = origin + '/frog.png'
  const person = {
    '@type': 'Person',
    '@id': origin + '/#drazail',
    name: 'Drazail',
    url: origin + '/',
    image,
    sameAs: [github],
    jobTitle: 'Systems designer and developer',
  }
  const schema =
    'note' in page
      ? { '@type': 'BlogPosting', headline: page.note.title, author: person, image }
      : page.app === 'about'
        ? { '@type': 'ProfilePage', mainEntity: person }
        : { '@type': page.app === 'notebook' ? 'CollectionPage' : 'WebPage', author: person }

  doc.title = page.title
  doc.querySelectorAll('head [data-page]').forEach((el) => el.remove())
  doc.querySelector('meta[name=description]')!.setAttribute('content', page.description)
  const canonical = doc.createElement('link')
  canonical.rel = 'canonical'
  canonical.href = url
  canonical.dataset.page = ''
  doc.head.append(canonical)
  const tags = {
    'og:title': page.title,
    'og:description': page.description,
    'og:url': url,
    'og:type': 'note' in page ? 'article' : 'website',
    'og:site_name': 'Drazail',
    'og:image': image,
    'og:image:alt': 'Drazail’s pixel-art frog gazing at the stars',
    'twitter:card': 'summary',
  }
  for (const [name, value] of Object.entries(tags)) {
    const tag = doc.createElement('meta')
    tag.setAttribute(name.startsWith('og:') ? 'property' : 'name', name)
    tag.content = value
    tag.dataset.page = ''
    doc.head.append(tag)
  }
  const script = doc.createElement('script')
  script.type = 'application/ld+json'
  script.dataset.page = ''
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    ...schema,
    url,
    name: page.title,
    description: page.description,
    inLanguage: 'en',
  }).replaceAll('<', '\\u003c')
  doc.head.append(script)
}
