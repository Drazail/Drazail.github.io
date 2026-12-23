import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { JSDOM } from 'jsdom'

test('the sitemap leads to readable, canonical HTML without running JavaScript', async () => {
  const origin = 'https://drazail.github.io'
  const sitemap = await readFile('dist/sitemap.xml', 'utf8')
  const xml = new JSDOM(sitemap, { contentType: 'application/xml' }).window.document
  const urls = [...xml.querySelectorAll('loc')].map((node) => node.textContent)
  assert.ok(urls.includes(origin + '/'))
  assert.ok(urls.includes(origin + '/notebook/on-building-worlds/'))
  assert.ok(!sitemap.includes('react-hash-demo'))
  assert.ok(
    (await readFile('dist/robots.txt', 'utf8')).includes('Sitemap: ' + origin + '/sitemap.xml'),
  )
  const titles = new Set()
  const linked = new Set()
  for (const url of urls) {
    const { pathname } = new URL(url)
    const html = await readFile('dist' + decodeURIComponent(pathname) + 'index.html', 'utf8')
    if (pathname === '/LB/') continue
    const { document } = new JSDOM(html, { url }).window
    assert.ok(document.querySelector('main h1')?.textContent, url)
    assert.ok(!titles.has(document.title), url)
    titles.add(document.title)
    assert.equal(document.querySelector('link[rel=canonical]').href, url)
    assert.equal(document.querySelector('meta[property="og:url"]').content, url)
    assert.ok(document.querySelector('meta[name=description]').content)
    const data = JSON.parse(
      document.querySelector('script[type="application/ld+json"]').textContent,
    )
    assert.equal(data.url, url)
    if (pathname === '/') {
      assert.equal(data.mainEntity.name, 'Drazail')
      assert.match(document.body.textContent, /formal epistemology/)
    }
    if (pathname.startsWith('/notebook/') && pathname !== '/notebook/') {
      assert.equal(data['@type'], 'BlogPosting')
      assert.ok(document.querySelector('article').textContent.trim())
    }
    for (const link of document.links) linked.add(link.href)
  }
  for (const url of urls) assert.ok(linked.has(url), url)
})

test('standalone apps are included byte for byte', async () => {
  for (const dir of ['LB', 'react-hash-demo', 'public/folio']) {
    for (const item of await readdir(dir, { recursive: true, withFileTypes: true })) {
      if (!item.isFile()) continue
      const path = item.parentPath + '/' + item.name
      const target = 'dist/' + path.replace(/^public[\\/]/, '')
      assert.ok((await readFile(path)).equals(await readFile(target)), path)
    }
  }
})

test('desktop and touch controls', async (t) => {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
  t.after(() => browser.close())
  const errors = []
  const url = server.resolvedUrls.local[0]
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(4000)
  await page.goto(url)
  await page.locator('.boot').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.boot').waitFor({ state: 'hidden' })
  const window = page.locator('.frame.active')
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  const shortcut = (name) => page.locator('.shortcuts').getByText(name).click()
  assert.equal(await page.locator('.frame, .tasks button').count(), 0)
  await shortcut('Library')
  await page.waitForURL(url + 'library/')
  await page.goBack()
  await window.waitFor({ state: 'hidden' })
  await button('Start').click()
  await button('Replay boot').click()
  await page.locator('.boot').waitFor({ state: 'hidden' })
  assert.equal(await page.locator('.frame, .tasks button').count(), 0)
  await shortcut('About Me')
  await window.getByText('Drazail').waitFor()
  assert.equal(
    await page.evaluate(() =>
      performance.getEntriesByType('resource').some((r) => r.name.includes('/folio/')),
    ),
    false,
  )
  const [folio] = await Promise.all([page.waitForEvent('popup'), shortcut('Folio')])
  folio.setDefaultTimeout(5000)
  folio.on('pageerror', (e) => errors.push(e.message))
  await folio.locator('.welcome').waitFor()
  assert.equal(new URL(folio.url()).pathname, '/folio/')
  const assets = await folio.evaluate(() =>
    performance.getEntriesByType('resource').map((r) => r.name),
  )
  assert.ok(!assets.some((url) => /Dashboard-|Dialog-|\.woff2|\/fa-/.test(url)))
  await folio.locator('.welcome-top button').click()
  await folio.locator('.preference-fields select').first().selectOption('fa')
  await folio.locator('html[lang="fa-IR"][dir="rtl"]').waitFor()
  await folio.locator('.preference-fields .main').click()
  await folio.locator('.demo-link').click()
  await folio.locator('.language-switch').waitFor()
  await folio.close()
  assert.equal(await page.locator('a[href*="react-hash-demo"],iframe').count(), 0)
  const repositories = ['react-hash', 'react-native-hash']
  for (const name of repositories) {
    await shortcut(name)
    assert.equal(await window.getAttribute('aria-label'), name)
    assert.ok(await window.locator('.repository p').textContent())
    const link = window.getByRole('link', { name: 'View on GitHub' })
    assert.equal(await link.getAttribute('href'), 'https://github.com/Drazail/' + name)
    assert.equal(await link.getAttribute('target'), '_blank')
    await window.getByLabel('Close', { exact: true }).click()
  }
  const box = await window.boundingBox()
  await page.mouse.move(box.x + 100, box.y + 22)
  await page.mouse.down()
  await page.mouse.move(box.x + 190, box.y + 40, { steps: 4 })
  await page.mouse.up()
  assert.equal(Math.round((await window.boundingBox()).x - box.x), 90)
  await button('Maximize').click()
  assert.ok((await window.boundingBox()).width > 1200)
  await button('Restore').click()
  await button('Ask the frog').click()
  await window.getByText(/philosophy written/).waitFor()
  await button('Minimize').click()
  assert.equal(await window.count(), 0)
  await page.locator('.tasks button').click()
  await shortcut('Notebook')
  await page.getByRole('link', { name: 'On building worlds' }).click()
  await window.locator('article h1').waitFor()
  await page.waitForURL(url + 'notebook/on-building-worlds/')
  await page.goBack()
  await window.locator('.row').first().waitFor()
  await page.goForward()
  await window.locator('article h1').waitFor()
  const reader = await browser.newPage({ javaScriptEnabled: false })
  await reader.goto(page.url())
  assert.match(await reader.locator('article').textContent(), /When I design a system/)
  await reader.close()
  await page.reload()
  await window.locator('article h1').waitFor()
  assert.equal(await page.title(), 'On building worlds — Drazail')
  await button('All notes').or(page.getByText('← All notes')).first().click()
  await shortcut('Workshop')
  const pixels = () => window.locator('canvas').evaluate((el) => el.toDataURL())
  const before = await pixels()
  const climate = await window.locator('.biome').textContent()
  await button('Surface').click()
  const surface = await pixels()
  assert.notEqual(surface, before)
  await button('Generate').click()
  assert.notEqual(await window.locator('.biome').textContent(), climate)
  assert.notEqual(await pixels(), surface)
  await button('Previous planet').click()
  assert.equal(await pixels(), surface)
  await button('Orbit').click()
  assert.equal(await pixels(), before)
  const downloaded = page.waitForEvent('download')
  await button('Save PNG').click()
  assert.match((await downloaded).suggestedFilename(), /^world-\d+\.png$/)
  await shortcut('Gallery')
  await window.getByAltText('Spiral galaxy').waitFor()
  await button('Next image').click()
  await window.getByAltText('Stargazer').waitFor()
  await shortcut('Library')
  await window.locator('summary').first().click()
  await page.locator('.tray [title=Settings]').click()
  assert.equal(await page.getByLabel('Aurora').count(), 0)
  await page.getByLabel('Moonlight').check()
  await button('Enable sound').click()
  await button('Mute').click()
  await page.keyboard.press('Escape')
  await button('Start').click()
  await button('Show desktop').click()
  assert.equal(await window.count(), 0)
  const visitors = page.locator('.visitor')
  assert.equal(await visitors.count(), 5)
  const discovered = new Set()
  const games = {
    Nova: 'Starfall',
    Pip: 'Lunar Leap',
    Cosmo: 'Little Civilizations',
    Echo: 'Void Sweeper',
    Bolt: 'Circuit Breaker',
  }
  const loadedGames = () =>
    page.evaluate(
      () =>
        performance
          .getEntriesByType('resource')
          .filter((r) =>
            /\/(Starfall|LunarLeap|Civilizations|VoidSweeper|CircuitBreaker)-.*\.js$/.test(r.name),
          ).length,
    )
  assert.equal(await loadedGames(), 0)
  for (const point of await visitors.all()) {
    const name = await point.getAttribute('aria-label')
    const visible = () => point.locator('svg').evaluate((el) => getComputedStyle(el).opacity)
    await page.mouse.move(0, 0)
    assert.equal(await visible(), '0')
    await point.hover()
    await page.waitForFunction(
      (el) => getComputedStyle(el).opacity === '1',
      await point.locator('svg').elementHandle(),
    )
    await point.click()
    assert.equal(await window.getAttribute('aria-label'), name)
    const arcade = window.locator('.arcade')
    await arcade.getByRole('heading', { name: games[name] }).waitFor()
    assert.equal(await loadedGames(), discovered.size + 1)
    const press = (label) => arcade.getByRole('button', { name: label, exact: true }).click()
    if (name === 'Nova') {
      await press('Play')
      await page.keyboard.press('Space')
      await arcade.getByText('Best 30').waitFor()
      await press('Pause')
    } else if (name === 'Pip') {
      await press('Play')
      const start = await pixels()
      await page.keyboard.press('Space')
      await page.waitForFunction(
        (prev) => document.querySelector('.frame.active canvas').toDataURL() !== prev,
        start,
      )
      await press('Pause')
      await arcade.getByText('Resume').waitFor()
    } else if (name === 'Cosmo') {
      await press('+1 year')
      await arcade.getByText('Year 1/80').waitFor()
      await arcade.getByLabel('Water').fill('100')
      const lost = arcade.getByText('Settlements lost', { exact: true })
      for (let i = 0; i < 12 && !(await lost.count()); i++) await press('+1 year')
      await lost.waitFor()
      await press('New world')
    } else if (name === 'Echo') {
      await press('D4 unexplored')
      await arcade.getByLabel('D4 0 adjacent').waitFor()
      await page.keyboard.press('ArrowRight')
      assert.match(await page.locator(':focus').getAttribute('aria-label'), /^E4 \d adjacent$/)
      await arcade.locator('.unseen').first().click({ button: 'right' })
      await arcade.getByText('9 beacons left').waitFor()
      await press('New field')
      assert.equal(await arcade.locator('.unseen').count(), 64)
    } else if (name === 'Bolt') {
      await arcade.locator('.wire').first().click()
      await arcade.getByText('1 turn', { exact: true }).waitFor()
      await page.keyboard.press('f')
      await arcade.getByText('2 turns', { exact: true }).waitFor()
      for (let i = 0; i < 16 && (await arcade.getByText('Hint (+5)').count()); i++)
        await press('Hint (+5)')
      await press('Next station')
      await arcade.getByText('Station 2').waitFor()
    }
    await window.getByLabel('Minimize').click()
    discovered.add(name)
  }
  assert.equal(discovered.size, 5)
  assert.equal(await page.locator('.frame[data-visitor]').count(), 5)
  await page.locator('.tray [title=Settings]').click()
  await page.getByLabel('Aurora').check()
  await page.locator('.wallpaper.theme4').waitFor()
  await page.getByLabel('Moonlight').check()
  await window.getByLabel('Close', { exact: true }).click()
  await visitors.first().click()
  assert.equal(await page.locator('.frame[data-visitor]').count(), 5)
  assert.equal(
    await window.getAttribute('aria-label'),
    await visitors.first().getAttribute('aria-label'),
  )
  await button('Start').click()
  for (const name of discovered) {
    assert.equal(await page.locator('.menu,.shortcuts').getByText(name, { exact: true }).count(), 0)
  }
  await button('Replay boot').click()
  await page.locator('.boot').waitFor({ state: 'hidden' })
  await page.locator('.wallpaper.theme1').waitFor()
  await visitors.first().click()
  await window.getByText('Best 30').waitFor()
  await window.getByLabel('Close', { exact: true }).click()
  await shortcut('LightBound')
  const game = page.locator('iframe[title="LightBound"][src="/LB/"]')
  await game.contentFrame().locator('#unity-canvas').waitFor()
  const viewport = await game.boundingBox()
  assert.ok(Math.abs(viewport.width / viewport.height - 9 / 16) < 0.01)
  const canvas = await game.contentFrame().locator('#unity-canvas').elementHandle()
  await window.getByLabel('Minimize').click()
  await game.waitFor({ state: 'hidden' })
  await page.locator('.tasks [title="LightBound"]').click()
  await game.waitFor()
  assert.ok(await canvas.evaluate((node) => node.isConnected))
  await window.getByLabel('Close').click()
  assert.equal(await game.count(), 0)
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [740, 360],
    [768, 1024],
  ]) {
    const phone = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    phone.setDefaultTimeout(3500)
    phone.on('pageerror', (e) => errors.push(e.message))
    await phone.goto(url)
    await phone.locator('.shortcuts').waitFor()
    assert.equal(await phone.locator('.boot').count(), 0)
    assert.equal(await phone.locator('.frame, .tasks button').count(), 0)
    await phone.locator('.shortcuts').getByText('About Me').tap()
    await phone.locator('.frame.active').waitFor()
    assert.equal(
      await phone.locator('.interior').evaluate((el) => el.scrollWidth > el.clientWidth),
      false,
    )
    await phone.getByLabel('Close', { exact: true }).tap()
    const folioLink = phone.locator('.shortcuts a[href="/folio/"]')
    assert.ok(await folioLink.isVisible())
    if (width === 320) {
      const [mobile] = await Promise.all([phone.waitForEvent('popup'), folioLink.tap()])
      mobile.setDefaultTimeout(5000)
      await mobile.locator('.welcome').waitFor()
      assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await mobile.close()
    }
    const point = phone.locator('[data-character="orbit"]')
    await point.tap()
    assert.equal(await point.getAttribute('data-revealed'), 'true')
    assert.equal(await phone.locator('.frame.active').count(), 0)
    await point.tap()
    await phone.getByRole('button', { name: '+1 year' }).tap()
    await phone.getByText('Year 1/80').waitFor()
    await phone.getByRole('dialog', { name: 'Cosmo', exact: true }).locator('.close').tap()
    if (width === 390 || width === 740) {
      for (const id of ['nova', 'pip', 'echo', 'bolt']) {
        const star = phone.locator('[data-character="' + id + '"]')
        await star.tap()
        await star.tap()
        const game = phone.locator('.frame.active .arcade')
        await game.waitFor()
        await phone.evaluate(() => document.fonts.ready)
        assert.ok(
          await phone
            .locator('.frame.active .interior')
            .evaluate(
              (el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
            ),
          id + ' overflow at ' + width,
        )
        const tap = (label) => game.getByRole('button', { name: label, exact: true }).tap()
        if (id === 'nova' || id === 'pip') {
          await tap('Play')
          await tap(id === 'nova' ? 'Drop' : 'Jump')
          if (id === 'nova') await game.getByText('Best 30').waitFor()
          await tap('Pause')
        } else if (id === 'echo') {
          await tap('Mode · Scan')
          await tap('A1 unexplored')
          await game.getByLabel('A1 beacon').waitFor()
        } else {
          await game.locator('.wire').first().tap()
          await game.getByText('1 turn', { exact: true }).waitFor()
        }
        await phone.locator('.frame.active .close').tap()
      }
    }
    for (const name of repositories) {
      await phone.locator('.shortcuts').getByText(name, { exact: true }).tap()
      const repo = phone.getByRole('dialog', { name, exact: true })
      await repo.getByRole('link', { name: 'View on GitHub' }).waitFor()
      assert.equal(await repo.evaluate((el) => el.scrollWidth > el.clientWidth), false)
      await repo.getByLabel('Close', { exact: true }).tap()
    }
    if (width === 320) {
      await phone.locator('.shortcuts').getByText('Workshop').tap()
      await phone.getByRole('button', { name: 'Surface' }).tap()
      await phone.getByRole('button', { name: 'Generate' }).tap()
      const box = await phone.locator('.planets canvas').boundingBox()
      assert.ok(box.x >= 0 && box.x + box.width <= width)
      await phone.locator('.frame.active .close').tap()
    }
    if (width === 390) {
      await phone.locator('.shortcuts').getByText('LightBound').tap()
      await phone.frameLocator('iframe').locator('#unity-canvas').waitFor()
      await phone.locator('.frame.active .close').tap()
    }
    await phone.locator('.shortcuts').getByText('Notebook').tap()
    await phone.locator('.frame.active .row').first().tap()
    await phone.locator('.frame.active article').waitFor()
    await phone.close()
  }
  assert.deepEqual(errors, [])
})
