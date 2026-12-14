# Polaris

Map software features, link them to source files, and record design decisions. Polaris runs offline on the desktop and in your browser. Save each map as JSON.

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

## Decide when to invoice

1. In the [CRM example](examples/crm.json), click **Quotes** and open the question about invoicing.
2. Enter “Invoice after delivery. If billing is offline, retry later.” Check **Make this link loose** and click **Record decision**.
3. Click the dashed line to **Invoices**. Change the label to `after delivery`, clear the old note, and click **Apply**.

## Find a feature by source file

Choose [Polaris](examples/polaris.json) from the project menu. Search for `apps/web/src/documents/files.ts`, select **JSON files**, and switch to **Technical** to see how [`writeProject`](apps/web/src/documents/files.ts) detects conflicting edits.

Search for `apps/web/src/documents/useFileOperations.ts#useFileConflict` to see when Polaris checks the file, or `apps/web/src/documents/browserFiles.ts#download` to trace a Markdown export.

Search for `apps/web/src/map/useMapGestures.ts#useMapGestures` to see how **Mind map** handles a drag, or `apps/web/src/app/workspace/useHistory.ts#useHistory` to see how **Project** keeps your undo history when you switch views.

Search for `apps/web/src/app/styles/theme.css` to find the Polaris theme or `apps/web/src/shared/ui/dialog.tsx#DialogContent` to trace the shared dialog used by **Features**.

Search for `apps/desktop/src/main.ts#openWindow` to see how Electron opens the editor and warns about unsaved changes.

## Map your own project

Choose **New project** from the project menu. Add two features, select the chain icon, then click the cards in order.

**Save before closing the tab.** If the file changes on disk, use **Save as…** to keep your edits in a copy, then reopen the original with **Open JSON**.

[Sample Markdown export](docs/crm-design.md) · [JSON schema](schemas/polaris.schema.json) · [Contributing](docs/CONTRIBUTING.md) · [MIT License](LICENSE)
