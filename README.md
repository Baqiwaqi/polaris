# Polaris

Map software features, show how they connect, and record design decisions. Polaris runs offline on the desktop and in your browser. Save each map as JSON.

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

Use Back and Forward to switch between views. You can also open a view directly with `#/map`, `#/list`, or `#/questions` after the file name. The URL identifies the view only. Save your project as JSON before reloading or closing the tab.

### Choose where projects are saved

Click the project name and open **Settings → Storage**. The desktop app saves new projects in the **Polaris** folder inside Documents. Use **Change folder** to pick another location or **Open folder** to see your files. In a supported browser, use **Choose folder** once. The browser may ask you to renew access later.

**Save** names a new JSON file after your project, adding a number if the name is taken. Existing projects keep their file when you change the default folder. Use **Save as…** to choose a different file. Turn on **Auto-save** to save changes to open projects after a one-second pause. It starts off.

Older projects still open. Saving or exporting a project omits component names, interfaces, implementation notes and source paths. To keep the original file, use **Save as…** before editing.

## Decide when to invoice

1. In the [CRM example](examples/crm.json), click **Quotes** and open the question about invoicing.
2. Enter “Invoice after delivery. If billing is offline, retry later.” Check **Make this link loose** and click **Record decision**.
3. Click the dashed line to **Invoices**. Change the label to `after delivery`, clear the old note, and click **Apply**.

## Find a feature

Choose [Polaris](examples/polaris.json) from the project menu. Press **Ctrl K** or **⌘ K**, search for `storage` and select **JSON files**. Search matches feature names, modules, descriptions and tags.

## Map your own project

Choose **New project** from the project menu. Use **+ Feature** to add each feature. The module appears under its name on the map and lets you filter the List. Press Enter or type a comma to add a tag.

To link two features, select the chain icon in the bottom toolbar. Click the starting feature, then the destination. Choose **Direct** if both steps must finish together or **Loose** if the next step can wait. Click **Link**.

**Save before closing the tab.** If the file changes on disk, use **Save as…** to keep your edits in a copy, then reopen the original with **Open JSON**.

[Sample Markdown export](docs/crm-design.md) · [JSON schema](schemas/polaris.schema.json) · [Contributing](docs/CONTRIBUTING.md) · [MIT License](LICENSE)
