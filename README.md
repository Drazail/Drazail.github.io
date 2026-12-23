# Drazail’s homepage

A static React desktop for GitHub Pages. The portfolio lives in `src/`. Vite copies artwork and site files from `public/` to the root of `dist/`. The build also copies both standalone apps unchanged. Only `dist/` is published.

## Local preview

Use Node 24 and run `npm ci`, then `npm run dev`. For a production preview, run `npm run build` and `npm run preview`. Run `npm test` after building to check the copied files and browser interactions. The browser tests use installed Chrome through Playwright.

## Folio

The desktop and Start menu open [Folio](https://github.com/Drazail/Folio) in a separate tab at `/folio/`. Opening the portfolio downloads no bookkeeping code.

To refresh this standalone app, run `npm ci` and `npm run build:pages` in the Folio repository. Replace `public/folio/` with the contents of `dist-pages/site/`, including its license files. Keep the separate `precompressed/` directory out of this repository. GitHub Pages handles gzip on the server. Run `npm run build` and `npm test` here before publishing.

## Publishing

Select **GitHub Actions** in the repository’s **Settings → Pages → Build and deployment** before publishing the source branch. A push to `master` or a manual run of the Portfolio workflow builds and deploys the site. See [GitHub’s guide to Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Notebook

The workflow checks the public repository `Drazail/writing`. Set the Actions variable `WRITING_REPO` to choose a different public repository in `owner/name` format. Only Markdown files directly inside `posts/` are imported. Use filenames like `2026-01-15-systems.md` for newest-first ordering, a first-level heading for the title, and absolute links for images.

The hourly workflow checks the latest commit on the writing repository’s default branch. A changed revision triggers a fresh build. Scheduled checks skip missing or empty repositories. A manual or push build without an available public writing repo uses the two bundled notes. Only put material intended for public display in the posts directory.

To preview locally, put a checkout of the writing repository in the ignored `writing-source/` directory and restart the dev server.

## Search and sharing

The production build writes readable HTML for the homepage, Library, Notebook, and individual notes. Use the production preview to check the generated HTML and `/sitemap.xml`. The development server renders the desktop in the browser.

A post named `posts/2026-01-15-systems.md` gets the URL `/notebook/2026-01-15-systems/`. Keep filenames stable when editing a published article. Empty or duplicate URL slugs fail the build. LightBound is included in the sitemap alongside the portfolio pages.

The canonical origin in `src/pages.tsx` and the sitemap address in `public/robots.txt` point to `https://drazail.github.io`. Update both if the domain changes.

## GitHub profile draft

[Profile README](profile/README.md) for the separate profile repository. Suggested bio — Systems designer and developer. Formal epistemology, mathematical computer science, and occasional worldbuilding.

For pins, lead with the two actively maintained libraries, react-native-hash and react-hash. Keep additional project selection open.
