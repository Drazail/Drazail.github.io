import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { JSDOM } from 'jsdom'
import createDOMPurify from 'dompurify'

// These independent sites keep their original paths and all their own assets.
for (const dir of ['LB', 'react-hash-demo']) {
  await cp(dir, 'dist/' + dir, { recursive: true })
}

// Vite resolves the same raw Markdown imports and JSX as the client build.
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
})
try {
  const { origin, pages, Reader, setMetadata } = await vite.ssrLoadModule('/src/pages.tsx')
  const dom = new JSDOM(await readFile('dist/index.html', 'utf8'))
  const doc = dom.window.document
  const purifier = createDOMPurify(dom.window)
  const urls = new Set()
  for (const page of pages) {
    if (urls.has(page.path) || page.path.includes('//')) {
      throw new Error('Duplicate or empty page slug: ' + page.path)
    }
    urls.add(page.path)
    setMetadata(doc, page)
    doc.getElementById('root').innerHTML = renderToStaticMarkup(
      createElement(Reader, { page, purifier }),
    )
    const folder = 'dist' + decodeURIComponent(page.path)
    await mkdir(folder, { recursive: true })
    await writeFile(folder + 'index.html', dom.serialize())
  }
  dom.window.close()
  urls.add('/LB/')
  const entries = [...urls].map((path) => '  <url><loc>' + origin + path + '</loc></url>')
  await writeFile(
    'dist/sitemap.xml',
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...entries,
      '</urlset>',
      '',
    ].join('\n'),
  )
} finally {
  await vite.close()
}
