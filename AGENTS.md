<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Brad OS UI

Compose screens from `@/components/ui`. Do not add another component library.

Custom tokens live in `app/globals.css`. The COSS default preset is `app/coss-default-preset.css`.

## UI copy

Headers, buttons, and other short UI labels use Title Case. This is a strongly held design belief. That includes page titles, section headers, dialog titles, nav items, tabs, menu labels, and button labels.

Sentence case stays for body copy, descriptions, helper text, and placeholders that are full sentences. Proper names stay as names.

Chord chart document content (the song title and songwriter line on the page) stays in sentence case.

Do not rewrite Title Case labels into sentence case.

## Adding a song

The public songbook is `content/songs` and `content/collections.json`. The local editor loads that catalog, overlays unpublished drafts from gitignored `.data/drafts.json`, and keeps favorites plus view prefs in the browser. Publish is the only catalog write: it saves dirty drafts, applies draft songbooks, removes deleted song files, then commits `content/songs` and `content/collections.json` and pushes.

To add a chart that survives another browser, write a project song file.

```bash
pnpm song:import <file-or-url> --songbook family-singalong
pnpm song:import <file-or-url> --songbook potluck --replace
pnpm song:index
```

`--songbook` is a collection id: `family-singalong` or `potluck`. `--replace` overwrites `content/songs/<slug>.json`. The editor catalog reads those files. A dirty draft keeps the unpublished chart until Publish or Discard Draft.

Song files are `content/songs/<slug>.json`:

```json
{
  "id": "song-slug",
  "title": "Song Title",
  "artist": "Songwriter and/or Artist",
  "collectionIds": ["family-singalong"],
  "key": "C",
  "timeSignature": "4/4",
  "bpm": "96",
  "sourceLabel": "Ultimate Guitar",
  "sourceUrl": "https://example.com/chart",
  "youtubeUrl": "https://www.youtube.com/watch?v=example",
  "appleMusicUrl": "https://music.apple.com/example",
  "spotifyUrl": "https://open.spotify.com/track/example",
  "sections": [{ "label": "[Verse]", "lines": ["C        G", "Lyric line"] }]
}
```

After writing or editing a song file by hand, run `pnpm song:index`. The editor and the public pages read the same project files. Unpublished editor work stays in `.data` until Publish.

Accepted inputs: a `.pages` file, PDF, saved HTML page, or one `http`/`https` URL. On a Mac, a Pages file with no preview PDF is converted with `textutil`.

If a URL returns no readable chart, or the site refuses the fetch, stop. Ask for a saved file or pasted chart text. Do not retry through a private API, a login, or a bot check. Pasted chart text can be written straight to the JSON shape above, then `pnpm song:index`.
