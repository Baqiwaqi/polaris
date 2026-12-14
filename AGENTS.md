# Polaris

Organize changes by domain. Keep a rule, the UI that uses it, and its styles in the same folder under `apps/web/src/`. Before adding or moving files, use the [ownership and import rules](docs/CONTRIBUTING.md#domain-structure). When naming a concept, use the [glossary](GLOSSARY.md).

Use [import aliases](docs/CONTRIBUTING.md#import-aliases) for internal imports, including files in the same folder. Keep project rules usable from Node and the browser. Put React state, file pickers, and DOM access outside those rules. Keep the offline build self-contained.

The [web app](apps/web/) owns the React editor for both platforms. Keep Electron window management and permissions in [apps/desktop/](apps/desktop/). The desktop build consumes the standalone web artifact through the pnpm workspace. Keep Node access out of the renderer.

When moving source files or renaming symbols, update the [Polaris walkthrough](examples/polaris.json) and its search examples. Run `pnpm check:designs --root .` for paths and check the optional `#symbol` names against the code.

## UI and assets

- Reuse the [local shadcn/ui components](apps/web/src/shared/ui/) and [shared controls](apps/web/src/shared/controls.tsx). Follow the [component conventions](docs/CONTRIBUTING.md#ui-and-assets) when adding a primitive. Keep domain behavior and layout with the owning domain.
- Use the Polaris [theme](apps/web/src/app/styles/theme.css) for colors, radii, and shadows. Keep Tailwind, DM Sans, and base styles in [globals.css](apps/web/src/app/styles/globals.css). Use Lucide for icons.
- Put branding in `apps/web/src/app/assets/`, domain assets in `apps/web/src/<domain>/assets/`, and assets reused across domains in `apps/web/src/shared/assets/`. Import assets through Vite so the offline HTML contains them. Reserve `public/` for files that must keep a fixed URL.

## Commands

Use only pnpm. Run commands from the repository root. Install dependencies with `pnpm install --frozen-lockfile` using the version pinned in [package.json](package.json).

- For a quick read-only check, run `pnpm check`. Run each check separately with `pnpm format:check`, `pnpm lint`, or `pnpm typecheck`.
- While editing, use `pnpm exec prettier --check <files>` and `pnpm exec oxlint --deny-warnings <files>` for specific paths. Use `pnpm exec prettier --write <files>` to apply formatting. Keep type checks project-wide.
- For code changes, run `pnpm check` and `pnpm test`. To test one domain while editing, pass its file to Vitest, for example `pnpm test tests/review.test.ts`.
- Run `pnpm dev` for Vite or `pnpm dev:desktop` for Electron. Use `pnpm build` for both builds and `pnpm package:desktop` for a local desktop bundle.
- For changes spanning domains, UI, or build output, run `pnpm verify`. It includes the code checks, design validation, Vitest with coverage, both builds, and Electron and Chrome tests. Use `pnpm test:desktop` to run the Electron checks on their own.
