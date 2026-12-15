# Polaris

Organize code by domain. Name folders so the path alone shows which feature or layer owns a file, as in `map/geometry.ts` or `app/workspace/useHistory.ts`. Avoid catch-all folders such as `shared/`, `utils/`, and `modules/`.

Keep a rule, the UI that uses it, and its styles in the same folder under `apps/web/src/`. Keep helpers, hooks, and types with their owner even when another domain imports them.

Before adding or moving files, follow the [ownership and import rules](docs/CONTRIBUTING.md#domain-structure). When naming a concept, use the [glossary](GLOSSARY.md).

Keep plans, progress updates, and findings in chat. Create or edit Markdown files only when the user explicitly asks for those changes.

Make intent clear through names, structure, and tests. Remove comments that repeat the code or excuse workarounds. Keep license notices, necessary tool directives, public API contracts, and explanations of external constraints the code cannot express. Use `no-comments` for comment reviews and `architect` when a finding calls for a redesign.

Never use `useEffect` or `setTimeout` to mask a race or wait for a render. Derive values during render, handle user actions in event handlers, and wait for observable conditions in tests. Reserve effects for synchronizing with external systems and timers for intentional delays or deadlines. Clean up subscriptions and timers.

Use [import aliases](docs/CONTRIBUTING.md#import-aliases) for internal imports, including files in the same folder. Keep project rules usable from Node and the browser. Put React state, file pickers, and DOM access outside those rules. Keep the offline build self-contained.

The [web app](apps/web/) owns the React editor for both platforms. Keep Electron window management and permissions in [apps/desktop/](apps/desktop/). The desktop build consumes the standalone web artifact through the pnpm workspace. Keep Node access out of the renderer.

When changing feature behavior, update the [Polaris example](examples/polaris.json) and its search examples as needed. Run `pnpm check:designs --root .` to validate the example designs.

## UI and assets

- Reserve [shadcn/](apps/web/src/shadcn/) for local shadcn/ui primitives and their dependencies. Follow the [component conventions](docs/CONTRIBUTING.md#ui-and-assets) when adding a primitive.
- Reuse [Modal and ModalFooter](apps/web/src/controls/Modal.tsx) and [IconButton](apps/web/src/controls/IconButton.tsx). Start new UI in its domain. Move a control to `controls/` only when multiple domains use it and it needs no domain data or behavior.
- Use the Polaris [theme](apps/web/src/app/styles/theme.css) for colors, radii, and shadows. Keep Tailwind, DM Sans, and base styles in [globals.css](apps/web/src/app/styles/globals.css). Use Lucide for icons.
- Put branding in `apps/web/src/app/assets/` and other assets in the owning domain's `assets/` folder. Import assets through Vite so the offline HTML contains them. Reserve `public/` for files that must keep a fixed URL.

## Commands

Use only pnpm. Run commands from the repository root. Install dependencies with `pnpm install --frozen-lockfile` using the version pinned in [package.json](package.json).

- For a quick read-only check, run `pnpm check`. Run each check separately with `pnpm format:check`, `pnpm lint`, or `pnpm typecheck`.
- While editing, use `pnpm exec prettier --check <files>` and `pnpm exec oxlint --deny-warnings <files>` for specific paths. Use `pnpm exec prettier --write <files>` to apply formatting. Keep type checks project-wide.
- For code changes, run `pnpm check` and `pnpm test`. To test one domain while editing, pass its file to Vitest, for example `pnpm test tests/review.test.ts`.
- Run `pnpm dev` for Vite or `pnpm dev:desktop` for Electron. Use `pnpm build` for both builds and `pnpm package:desktop` for a local desktop bundle.
- For changes spanning domains, UI, or build output, run `pnpm verify`. It includes the code checks, design validation, Vitest with coverage, both builds, and Electron and Chrome tests. Use `pnpm test:desktop` to run the Electron checks on their own.
