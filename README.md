# Brad's Songbook

Browse, edit, transpose, and export chord charts in Brad Siefert's Current Template layout.

## Scripts

- `pnpm dev` — start the app
- `pnpm typecheck` — TypeScript
- `pnpm lint` — ESLint
- `pnpm test` — chord transposition and PDF export tests
- `pnpm song:import` — add a chart from a file or URL to `content/songs`
- `pnpm build` — production build

`/` is the public song list. `/songs/<id>` is a public chart. `/editor` is the local editor.

The editor loads published songs from `content/songs`. Unpublished chart and songbook edits persist in `.data/drafts.json`. Favorites, selection, and transpose stay in the browser. Use Publish to write drafts to `content/songs` and `content/collections.json`, commit those files, and push so Netlify can rebuild. Use Import Chart to add one Pages file, PDF, saved HTML page, or URL. Use Export JSON to download a catalog, drafts, and prefs backup.

The public songbook is the project song files. Deploy by pushing `main` to GitHub after Netlify is connected to the repo.
