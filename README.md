# Polaris

Map software features and show how they work together. Polaris runs offline on the desktop and in your browser. Save a project as JSON, export the map as a PNG or share the design as Markdown.

![CRM map showing how Quotes connects to Customers, Products, Invoices and Email](docs/crm-map.png)

## Run locally

Use Node.js 24 or later and the pnpm version pinned in [package.json](package.json). Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. Run `pnpm dev:desktop` to open the same editor in Electron. The first launch downloads Electron.

### Use Polaris offline

- **Browser** — Run `pnpm build:web` and open `apps/web/dist/polaris.html` directly. You can copy that one file to another computer.
- **Desktop** — Run `pnpm package:desktop` and open Polaris in `apps/desktop/release/`. Keep the whole folder for your operating system and CPU together. It includes Electron and the editor, so it starts without a server or a separate Node.js installation.

## Open a project

The start screen lists saved projects and examples. Choose **Open JSON** to browse for a file or **New project** to start with an empty map. Click the project name in the editor to switch between open projects.

Use **Mind map** to explore links and **List** to read descriptions or filter by module. In the browser, `#/map` and `#/list` select the view. The URL contains no project data.

## Decide when to invoice

Open [CRM platform](examples/crm.json) under **Examples**. In this design, approving a quote creates a draft invoice. To show that invoicing can wait until delivery, edit the existing link.

1. In **Mind map**, select **Quotes**, press **L** and select **Invoices**. Polaris opens **Edit link**.
2. Choose **Loose** and change **Link label** from `on approval` to `after delivery`.
3. Replace the note with “Create a draft invoice after delivery.” Click **Apply**.

The line from **Quotes** to **Invoices** is now dashed. Click the line to edit the link again.

## Map your own project

1. Choose **New project**, enter a name and click **Create project**.
2. Press **N** or click **+ Feature**. Enter a name and a module, then click **Add feature**. Repeat for a second feature.
3. Select the starting feature, press **L** and select the destination. You can also click the chain icon in the bottom toolbar and pick both features in order.
4. Choose **Direct** if both steps must finish together or **Loose** if the next step can wait. Enter a label and click **Link**.
5. Click **Save** before reloading or closing Polaris.

In **List**, **L** opens the link form with the selected feature in **From**. Choose the destination in **To**.

## Find a feature

Open the [Polaris example](examples/polaris.json). Press **Ctrl+K** or **⌘+K**, search for `storage` and select **JSON files** to see it on the map.

Search matches feature names, modules, descriptions and tags. In the feature editor, press **Enter** or type a comma to add a tag.

## Keyboard shortcuts

Use **⌘** in place of **Ctrl** on macOS. **N** and **L** work in both views when no menu or dialog is open and you're outside a text field or dropdown.

| Action                    | Shortcut                       |
| ------------------------- | ------------------------------ |
| Add a feature             | **N**                          |
| Link features             | **L**                          |
| Stop linking on the map   | **Esc**                        |
| Open a JSON file          | **Ctrl+O**                     |
| Save the project          | **Ctrl+S**                     |
| Save as a separate file   | **Ctrl+Shift+S**               |
| Find a feature            | **Ctrl+K**                     |
| Undo or redo a change     | **Ctrl+Z** or **Ctrl+Shift+Z** |
| Fit the map to the screen | **0**                          |

## Choose where projects are saved

Open **Settings** from the start screen or the project menu. Under **Storage**, choose a default folder for new projects.

- **Desktop** — Polaris uses the **Polaris** folder inside Documents by default. Click **Change folder** to pick another location or **Open folder** to see your files.
- **Browser** — Click **Choose folder** if available. The browser may ask you to renew access later. Without a default folder, **Save** opens a file picker or downloads a JSON copy.

Polaris adds instructions for coding agents to the default folder. It creates `AGENTS.md`, `CLAUDE.md` and the `polaris-design` skill if they are missing. Existing instructions stay unchanged.

In the default folder, **Save** names new JSON files after the project and adds a number if the name is taken. Changing the default folder leaves existing projects in place. **Auto-save** is off by default. Turn it on to save changes to all open projects after a one-second pause.

If another app changes the file, use **Save as…** to keep your edits in a copy. Use **Reload file** to discard your unsaved edits and load the version on disk.

**Older projects** still open. Saving or exporting a project omits component names, interfaces, implementation notes and source paths. To keep the original file, use **Save as…** before editing.

[Sample Markdown export](docs/crm-design.md) · [JSON schema](schemas/polaris.schema.json) · [Contributing](docs/CONTRIBUTING.md) · [MIT License](LICENSE)
