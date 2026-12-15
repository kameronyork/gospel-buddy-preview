# My Gospel Buddy

[My Gospel Buddy](https://www.mygospelbuddy.com/) is a static GitHub Pages site. The public HTML, CSS, and JavaScript are the files you edit. There is no page generator, installation, compilation, or RStudio step to edit and publish the site.

- Edit pages in `index.html`, `search/`, `bingo/`, `blog/`, `info/`, `a-type-and-a-shadow/`, `help/`, and `docs/`. In GitHub, press `.` to open the web editor.
- The original navigation and footer are plain HTML on each page. Keep the Bootstrap dropdown markup and IDs unchanged; the tools and forms can be used without any new layout loader. Shared styling and scripts are under `assets/css/`, `assets/js/`, and `assets/static/`.
- Search logic remains in `search/`: the reference search in `search.js`, conference text search in `words-search.js`, scripture text search in `text-search.js` (with `text-worker.js` and `text-engine.js`). Bingo uses `assets/static/bingo-app.js`.
- Each page declares its own canonical URL, Open Graph, and X/Twitter card in its HTML head. Update that page's metadata directly.
- `assets/static/` holds shared, formerly embedded resources. Filenames ending in a hash are extracted snapshots of the original resources; do not upgrade those libraries as part of page edits. The existing legacy `_includes/` URLs remain available but are no longer the page templates.
- The compressed scripture data, public conference and Bingo data sources, extension policy URLs, and GitHub Pages domain are unchanged. `scripts/update-scriptures.R` is only for optional maintenance of the bundled scripture snapshot and is not part of publishing.

Run `python3 -m http.server` from the repo root to serve a local copy; the tools still need their existing public dataset endpoints. Run `node --test tests/scripture-text.test.cjs` to check search logic and the scripture snapshot. Check the three search modes and Bingo (including PDF download) before releasing. The former authoring sources for public pages are retained in git history; unpublished drafts are left alone.
