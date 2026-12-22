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

Library edits persist in `localStorage`. Use Publish to write a chart to `content/songs`. Use Publish to Site to commit those files and push so Netlify can rebuild. Use Import Chart to add one Pages file, PDF, saved HTML page, or URL. Use Export → Import JSON to restore a full library backup. On load, project song files in `content/songs` are inserted when their id is new and refreshed when the file has changed.

The public songbook is the project song files. Deploy by pushing `main` to GitHub after Netlify is connected to the repo.
