# Polaris

Map software features, link them to source files, and record design decisions. Polaris runs offline in your browser and saves each map as JSON.

![CRM map showing how Quotes connects to Customers, Products, Invoices and Email](docs/crm-map.png)

## Run locally

With Node.js 24 or later installed, run these commands from the repository root.

```sh
npm ci
npm run build
```

Open `dist/polaris.html` in your browser.

## Decide when to invoice

1. In the [CRM example](examples/crm.json), click **Quotes** and open the question about invoicing.
2. Enter “Invoice after delivery. If billing is offline, retry later.” Check **Make this link loose** and click **Record decision**.
3. Click the dashed line to **Invoices**. Change the label to `after delivery`, clear the old note, and click **Apply**.

## Find a feature by source file

Choose [Polaris](examples/polaris.json) from the project menu. Search for `src/files.ts`, select **JSON files**, and switch to **Technical** to see how [`writeProject`](src/files.ts) detects conflicting edits.

## Map your own project

Choose **New project** from the project menu. Add two features, select the chain icon, then click the cards in order.

**Save before closing the tab.** If the file changes on disk, use **Save as…** to keep your edits in a copy, then reopen the original with **Open JSON**.

[Sample Markdown export](docs/crm-design.md) · [JSON schema](schemas/polaris.schema.json) · [Contributing](docs/CONTRIBUTING.md) · [MIT License](LICENSE)
