# Contributing to Polaris

Use Node.js 24 or newer and npm. The browser tests also require Google Chrome.

## Build and run

```sh
git clone https://github.com/Baqiwaqi/polaris.git
cd polaris
npm ci
npm run build
```

Open `dist/polaris.html` in your browser. The build embeds the app, both sample designs, styles, icons, fonts, and license notices in that file. Rebuild and refresh the tab after changing the source. Save any open designs first.

## Verify a change

Run `npm run verify` for the same checks as CI. To run individual steps, use the commands below.

| Command | What it checks |
| --- | --- |
| `npm run build` | TypeScript types and the standalone build |
| `npm run check -- --root .` | The example designs and their source paths |
| `npm test` | Model behavior, validation, file conflicts, CLI behavior, and the sample export |
| `npm run test:ui` | The built app in Chrome, including offline use, file operations, touch input, and seven viewport sizes |

The browser tests print the directory containing their screenshots. If the opening view changes, review the new `1440.png` before updating [the README screenshot](crm-map.png).

To refresh the [sample Markdown export](crm-design.md) after changing the CRM example or the exporter, run this command from the repository root.

```sh
node --input-type=module -e "import { crm } from './src/crm.ts'; import { markdown } from './src/model.ts'; process.stdout.write(markdown(crm()))" > docs/crm-design.md
```

## Find your way around

Start with the [Polaris map](../examples/polaris.json). To explore it interactively, choose **Polaris** in the project menu of the built app.

| Area | Entry points |
| --- | --- |
| Project state, navigation, undo and redo | [App.tsx](../src/App.tsx) |
| Map, camera, pointer gestures and line routing | [Map.tsx](../src/Map.tsx), [geometry.ts](../src/geometry.ts) |
| Editors, panels and shared controls | [forms.tsx](../src/forms.tsx), [views.tsx](../src/views.tsx), [ui.tsx](../src/ui.tsx) |
| Features, links, suggested questions, decisions and Markdown | [model.ts](../src/model.ts) |
| File access, change detection and JSON serialization | [documents.ts](../src/documents.ts), [files.ts](../src/files.ts) |
| Build and design validation | [build.mjs](../build.mjs), [check.mjs](../check.mjs) |

## Working with project data

Keep personal designs in `designs/` and exports in `exports/`. Git ignores both directories. The two tracked files in [examples](../examples/) ship inside every build, so use fictional data there.

When changing the file format, update the [schema](../schemas/polaris.schema.json), runtime validation, and round-trip tests together. Preserve existing project IDs, source references, and user-written text. The legacy storage key in [documents.ts](../src/documents.ts) lets users recover older maps when their browser still exposes that storage.

For a bug report, include your browser, the steps to reproduce the issue, and what you expected to happen. A small example using fictional data helps reproduce issues with a specific map.
