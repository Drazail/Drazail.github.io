import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    {
      name: 'folio-directory-index',
      apply: 'serve',
      configureServer(server) {
        // Match Pages' directory index before Vite falls back to the desktop.
        server.middlewares.use((req, _res, next) => {
          req.url = req.url?.replace(/^\/folio\/(?=\?|$)/, '/folio/index.html')
          next()
        })
      },
    },
  ],
})
