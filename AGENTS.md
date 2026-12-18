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
