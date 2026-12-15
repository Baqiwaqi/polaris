# Contributing to Polaris

Use Node.js 24 or newer and the pnpm version pinned in [package.json](../package.json). Keep dependency changes in `pnpm-lock.yaml`. The browser tests also require Google Chrome.

## Build and run

```sh
git clone https://github.com/Baqiwaqi/polaris.git
cd polaris
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. Changes to React components and styles appear as you edit. Save open designs before reloading the tab.

Run `pnpm dev:desktop` to build and open the editor in Electron. Rerun it to pick up source changes. The first launch or package build needs a connection to download Electron.

The [pnpm workspace](../pnpm-workspace.yaml) pins shared dependency ranges in its catalog. Use `pnpm --filter @polaris/web add <package>` for renderer dependencies and `pnpm --filter @polaris/desktop add -D <package>` for packaging tools. Run commands from the repository root.

### Build outputs

[Turborepo](../turbo.json) follows the dependency from desktop to web. Run `pnpm build` to build both apps and check their types.

- `pnpm build:web` creates `apps/web/dist/polaris.html` with the editor, both [example designs](../examples/package.json), styles, icons, fonts, and license notices. Open it directly to test offline use, or run `pnpm preview` to serve the build locally.
- `pnpm build:desktop` builds web first and prepares `apps/desktop/dist/`. The [Electron main process](../apps/desktop/src/main.ts) serves the bundled HTML at `polaris://app/` and handles the unsaved changes prompt. The [preload script](../apps/desktop/src/preload.cts) exposes project storage operations to the sandboxed renderer. The [desktop storage code](../apps/desktop/src/storage.ts) owns the native pickers, default folder and file access. It returns IDs for JSON files the user selected or Polaris created.
- `pnpm package:desktop` bundles the compiled files with Electron for the current machine in `apps/desktop/release/`. This is a local, unsigned distribution. Keep the executable and its resources together.

## Verify a change

Run `pnpm check` to lint, check formatting, and type-check the project without changing files. Run `pnpm format` to apply Prettier. The sample designs and Markdown export keep the exact format produced by Polaris.

Run `pnpm verify` for the full CI workflow. It runs the code checks, validates the example designs, runs Vitest with coverage, builds both apps, and tests them in Electron and Chrome. Electron needs a display. On headless Linux with Xvfb installed, run `xvfb-run -a pnpm verify`.

| Command                       | What it checks                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------ |
| `pnpm lint`                   | JavaScript and TypeScript with Oxlint                                                                  |
| `pnpm format:check`           | Formatting with Prettier                                                                               |
| `pnpm typecheck`              | TypeScript types in the app, scripts, tests, and configuration files                                   |
| `pnpm check:designs --root .` | The example designs, including links and question ownership                                            |
| `pnpm build`                  | TypeScript types and both application builds                                                           |
| `pnpm test`                   | Run the Vitest suite once for project rules, map geometry, file operations, exports, and the CLI       |
| `pnpm test:watch`             | Rerun affected Vitest tests as files change                                                            |
| `pnpm test:coverage`          | Check coverage per file and write the HTML report to `coverage/index.html`                             |
| `pnpm test:ui`                | The built app in Chrome, including offline use, file operations, touch input, and seven viewport sizes |
| `pnpm test:desktop`           | Electron startup, offline navigation, disk writes, exports, conflicts and the close prompt             |

Run a single domain with `pnpm test tests/review.test.ts`. Vitest runs in Node and uses the same import aliases as the app. The [coverage configuration](../vitest.config.ts) requires at least 90% of lines, statements, and functions and 85% of branches in each TypeScript rules file and CLI script.

Vitest tests the workspace store in Node and the [workspace hooks](../tests/workspace-hooks.test.ts) and [document hooks](../tests/document-hooks.test.ts) in Happy DOM. Playwright tests the complete app in Chrome, including file pickers and offline navigation. The browser tests print the directory containing their screenshots. If the opening view changes, review the new `1440.png` before updating [the README screenshot](crm-map.png).

To refresh the [sample Markdown export](crm-design.md) after changing the CRM example or the exporter, run this command from the repository root.

```sh
node --input-type=module -e "import { crm } from '#documents/examples.ts'; import { markdown } from '#documents/markdown.ts'; process.stdout.write(markdown(crm()))" > docs/crm-design.md
```

### What Oxlint checks

The [Polaris lint configuration](../oxlint.config.ts) extends the [standard NKZW preset](https://github.com/nkzw-tech/oxlint-config). The preset sets `correctness: 'off'` to select rules individually. Enabling the whole category would also select default rules from every active plugin. Polaris adds its own [import boundaries](#import-aliases), cycle checks, deprecated API checks and Vitest assertion settings.

| Area        | Example of what the check catches                                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Imports     | A relative import, a map import in `controls`, or a Polaris control imported by a shadcn primitive                                         |
| TypeScript  | A reference to a deprecated API such as `BeforeUnloadEvent.returnValue`, a Promise left unhandled, or a double assertion through `unknown` |
| React       | A missing hook dependency, a synchronous state update inside an effect, or a native `<button>` without an explicit `type`                  |
| Consistency | Missing braces on an `if` branch or `Feature[]` where the preset expects `Array<Feature>`                                                  |
| Tests       | A focused `test.only` or more than two arguments passed to `expect`                                                                        |

Run `pnpm exec oxlint --print-config` to see the merged rules and file overrides. The [type-aware checks](https://oxc.rs/docs/guide/usage/linter/type-aware) use the project's TypeScript information. The preset also enables compiler diagnostics and reports unused lint suppressions. The generated TanStack route tree is excluded.

`pnpm lint` checks the repository and fails on warnings. To apply automatic fixes to one file, run `pnpm lint --fix apps/web/src/map/useMapTools.ts`. Review the diff, run Prettier on the edited file, then rerun `pnpm check` and the relevant tests. Prettier handles layout and spacing. Oxlint checks code patterns and TypeScript checks the types across both apps.

## Domain structure

Polaris has one [project vocabulary](../GLOSSARY.md). Start with the behavior you want to change. Each folder under `apps/web/src/` owns its rules, React UI, and styles. The [Polaris example](../examples/polaris.json) maps the features of the editor.

| Folder       | Responsibility                                                        | Start here                                                                                                                                                    |
| ------------ | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `design/`    | Project structure, features, links, validation, search and bulk entry | [Project](../apps/web/src/design/project.ts), [validation](../apps/web/src/design/validation.ts), [feature editor](../apps/web/src/design/FeatureEditor.tsx)  |
| `review/`    | Suggested questions, decisions and their effects on links             | [Questions](../apps/web/src/review/questions.ts), [decision editor](../apps/web/src/review/DecisionEditor.tsx)                                                |
| `map/`       | Card placement, line routing, zoom and gestures                       | [Canvas](../apps/web/src/map/Canvas.tsx), [gestures](../apps/web/src/map/useMapGestures.ts), [geometry](../apps/web/src/map/geometry.ts)                      |
| `documents/` | Open projects, file conflicts, JSON and Markdown                      | [Open documents](../apps/web/src/documents/useDocuments.ts), [files](../apps/web/src/documents/files.ts), [Markdown](../apps/web/src/documents/markdown.ts)   |
| `app/`       | Navigation, selection, history, dialogs and layout across views       | [Layout](../apps/web/src/app/AppLayout.tsx), [router](../apps/web/src/app/router.ts), [editing session](../apps/web/src/app/workspace/Workspace.tsx)          |
| `routes/`    | Map URL paths to domain views and share layouts between views         | [Root route](../apps/web/src/routes/__root.tsx), [feature panel](../apps/web/src/routes/_features.tsx), [map route](../apps/web/src/routes/_features/map.tsx) |
| `controls/`  | Polaris controls used across domains without project data             | [Modal and ModalFooter](../apps/web/src/controls/Modal.tsx), [IconButton](../apps/web/src/controls/IconButton.tsx)                                            |
| `shadcn/`    | Local shadcn/ui primitives and their dependencies                     | [Primitives](../apps/web/src/shadcn/ui/), [class merging](../apps/web/src/shadcn/cn.ts)                                                                       |

### Placing a change

- Put project rules in plain TypeScript so the app, [design checker](../scripts/check-designs.ts), and tests can use them without a browser. Let editors collect input and submit one updated project per undo step.
- Keep dependencies one-way. `review` and `map` use `design`. `documents` uses `design` and reads `review` for the Markdown export. `app` connects them through props and callbacks.
- Add each view as a file in [apps/web/src/routes](../apps/web/src/routes). Use `useWorkspace()` to read the active project and its questions. Connect the view to the [workspace hooks](../apps/web/src/app/workspace/) for selection, editor actions and history.
- Put views that share the feature panel under [`_features/`](../apps/web/src/routes/_features). This layout renders its child through `<Outlet />` and adds no URL segment. [Questions](../apps/web/src/routes/questions.tsx) sits directly under the root. Hash history keeps links working offline.
- Reuse code from the domain that owns it. For example, the decision editor imports the feature picker and the map legend imports the link kind label from [design](../apps/web/src/design/ProjectFields.tsx). Keep their styles in [design.css](../apps/web/src/design/design.css). Apply the same rule to hooks, types, helpers, and assets. Avoid general-purpose folders such as `shared/` or `utils/`.
- Use lowercase folder names. Name a React file after its main component, such as `FeatureEditor.tsx`. Use descriptive names for rules, such as `questions.ts`.
- Test rules through their public functions in `tests/<domain>.test.ts` with Vitest. Test browser interactions in [tests/ui.mjs](../tests/ui.mjs). Keep the examples, README and browser tests in sync with the editor.

For example, a new reason to suggest a question belongs in `review/questions.ts` with a case in `tests/review.test.ts`. Changing where its marker appears on a card belongs in [FeatureCard](../apps/web/src/map/FeatureCard.tsx) or [map.css](../apps/web/src/map/map.css).

Keep camera calculations in [viewport.ts](../apps/web/src/map/viewport.ts). The [gesture hook](../apps/web/src/map/useMapGestures.ts) previews a drag in [MapScene](../apps/web/src/map/MapScene.tsx) and sends one move to the route on release. Test gestures and keyboard controls in [canvas.test.ts](../tests/canvas.test.ts) and coordinate calculations in [map.test.ts](../tests/map.test.ts).

### UI and assets

Start new UI in the domain that owns the interaction. Reuse [Modal and ModalFooter](../apps/web/src/controls/Modal.tsx) for dialogs and form actions and [IconButton](../apps/web/src/controls/IconButton.tsx) for labeled icon buttons. For example, [EditorDialogs](../apps/web/src/app/EditorDialogs.tsx) owns the delete confirmation and the [workspace](../apps/web/src/app/workspace/types.ts) owns the deletion request.

Move a control to `controls/` only when multiple domains use it and it works without domain data or behavior. Reserve `shadcn/` for the [local primitives](../apps/web/src/shadcn/ui/) and their dependencies. Oxlint limits internal imports in controls to `#controls/` and `#shadcn/`. Primitives can only use `#shadcn/`.

Keep primitive filenames in kebab case, such as `dropdown-menu.tsx`. To add a primitive, follow these steps.

1. Preview a new component with `pnpm --dir apps/web dlx shadcn@4.24.1 add <component> --dry-run`. Check the paths in [components.json](../apps/web/components.json) and review any dependencies. Omit `--dry-run` to add it. Preserve local customizations when the CLI proposes replacing a file.
2. Use `#shadcn/ui/<component>.tsx` for imports and `cn` from `#shadcn/cn.ts` to merge Tailwind classes. If the CLI installs the standalone `cn` package, update its imports and run `pnpm --filter @polaris/web remove cn`. Use utilities such as `bg-primary` and `text-primary-foreground` from the [Polaris theme](../apps/web/src/app/styles/theme.css). Keep the app shell in [layout.css](../apps/web/src/app/styles/layout.css) and domain styles beside their views.
3. Keep fonts and images local. Reference assets from source so Vite embeds them like the [Polaris logo](../apps/web/src/app/assets/polaris.svg). Run `pnpm verify` and check keyboard focus and the mobile layout in the offline build.

### Workspace state

The [storage settings](../apps/web/src/documents/StorageSettings.tsx) apply across projects. Electron keeps the folder and auto-save preference in its user data directory. Browsers with a folder picker keep a directory handle and the preference in IndexedDB. [Document storage](../apps/web/src/documents/storage.ts) selects the destination for new files. Keep the existing file and conflict checks for later saves.

The [document hook](../apps/web/src/documents/useDocuments.ts) connects [open projects](../apps/web/src/documents/useOpenDocuments.ts) to [file operations and conflict checks](../apps/web/src/documents/useFileOperations.ts). The open projects outlive the editing session. [WorkspaceProvider](../apps/web/src/app/workspace/Workspace.tsx) creates a [Zustand store](../apps/web/src/app/workspace/store.ts) for each session. Switching views keeps the session. Switching projects or reloading a file starts a new one.

- Use `useWorkspaceState` with a selector for the value a view needs. Keep form drafts and gestures local to their UI.
- Commit project changes through [useHistory](../apps/web/src/app/workspace/useHistory.ts). The document holds the current version and the store keeps up to 60 undo steps.
- Keep shared types in the owning domain, such as [workspace types](../apps/web/src/app/workspace/types.ts). Keep browser listeners in hooks so the store can run in Node.

### Route generation

The TanStack Router plugin runs before React in [Vite](../apps/web/vite.config.ts). Run `pnpm dev` or `pnpm build` after adding, moving, or removing a route. Include the resulting [route tree](../apps/web/src/routeTree.gen.ts) with the route changes so type checking works on a fresh checkout. The generator owns the file and its relative imports. Prettier and Oxlint skip it.

### Import aliases

Use the aliases in the owning workspace's `package.json` for all internal imports and re-exports, including files in the same folder. Keep the file extension. The [web manifest](../apps/web/package.json) resolves the editor imports. The [root manifest](../package.json) maps those same aliases for the CLI and tests.

```ts
import type { Project } from '#design/project.ts'
import { questionsFor } from '#review/questions.ts'
```

When adding a domain, register its alias in both manifests and declare its dependencies in [oxlint.config.ts](../oxlint.config.ts). Run `pnpm lint` to check aliases, dependency directions, and cycles.

## Working with project data

Keep personal designs in `designs/` and exports in `exports/`. Git ignores both directories. Both JSON designs exported by [the examples workspace](../examples/package.json) ship inside every build, so use fictional data there.

To validate your own design, run `pnpm check:designs designs/my-project.json`. Without file arguments, the checker reads the bundled examples. Use `--root /path/to/project` to check the examples in another checkout.

When changing the file format, update the [schema](../schemas/polaris.schema.json), runtime validation, and round-trip tests together. Preserve project IDs, descriptions, tags, links, questions and decisions. The legacy storage key in [useOpenDocuments.ts](../apps/web/src/documents/useOpenDocuments.ts) lets users recover older maps when their browser still exposes that storage.

For a bug report, include your browser, the steps to reproduce the issue, and what you expected to happen. A small example using fictional data helps reproduce issues with a specific map.
