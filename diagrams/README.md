# Diagrams

Four Mermaid sources describe the same system from different angles:

- `er.mmd` — entities, keys and relationships (the data model).
- `dfd-level0.mmd` — context-level data flow: external entities, the portal process, four stores.
- `dfd-level1.mmd` — decomposed data flow: five sub-processes and their stores.
- `flowchart.mmd` — the 12 transitions of `workflow/workflow.json`, including side paths.

Rendered PNGs are in `png/`. To reproduce them:

1. Install dependencies once: `npm install --ignore-scripts`
2. Set `PUPPETEER_EXECUTABLE_PATH` to a local Chromium binary (on this machine, the Playwright headless shell at `%LOCALAPPDATA%\ms-playwright\chromium_headless_shell-1243\chrome-headless-shell-win64\chrome-headless-shell.exe`).
3. Run `npm run render`.

Validate with `npm run verify:diagrams` — it checks that every entity and status in the workflow model appears in the matching diagram and that each PNG has a valid PNG signature.
