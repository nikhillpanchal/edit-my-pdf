# Edit My PDF

A free, browser-based PDF editor for editing text, images, pages and PDFs locally — without uploading your documents to a server.

🌐 **[Open Edit My PDF](https://nikhillpanchal.github.io/edit-my-pdf/)**

---

## 🚀 Features

- ✏️ Edit existing PDF text
- 🖼️ Select, replace and remove PDF images
- 📄 Add and manage PDF pages
- 🔄 Rotate and reorder pages
- 🗑️ Delete pages
- 📎 Add PDFs to an existing document
- ✍️ Add signatures and annotations
- 📝 Fill supported PDF form fields
- 🔗 Merge and split PDF documents
- 🗜️ Compress PDFs
- ↩️ Undo and redo editing actions
- 💻 Runs entirely in the browser

---

## 🔒 Privacy by Design

Edit My PDF is designed around client-side document processing.

Your PDF is processed directly in the browser using JavaScript. The application does not require users to upload their documents to a backend server for editing.

**Your documents stay on your device during normal editing workflows.**

---

## 🧩 PDF Editing Architecture

The editor is designed to preserve the original PDF rather than rasterizing every page during normal editing and export.

### Native PDF preservation

Original PDF page content remains native PDF content wherever possible, while localized edits are applied only where changes are required.

This helps preserve:

- Text selectability
- Vector graphics
- Original page quality
- Existing PDF structure
- Embedded images

### Existing text editing

Existing PDF text uses a hybrid replacement approach.

The original page remains native/vector content while replacement text is rendered locally and composited only over the affected region.

This approach helps handle real-world PDFs containing subsetted and CID-encoded fonts without modifying or corrupting the original font data.

### Font handling

Font family, weight, style, dimensions and page coordinates are discovered from the current PDF at runtime rather than assuming a specific document template or font.

Where the original PDF font cannot safely encode newly entered Unicode text, the editor can fall back to localized high-DPI rendering for the replacement rather than modifying the source font.

### Image handling

Existing PDF images — including small images, icons and image masks — can be discovered and selected.

Supported image workflows include:

- Replace image
- Remove image
- Delete image frame
- Re-select replacement images

---

## 🌍 Universal PDF Design

The editor is not designed around a single resume template or document format.

It discovers document characteristics from the PDF being edited, including:

- Font family
- Font weight
- Font style
- Text dimensions
- Page coordinates
- Background characteristics
- Existing images and image masks

This allows the editor to work across different PDF layouts instead of relying on hard-coded resume templates or specific text strings.

---

## 🗜️ Compression

The Compress tool uses different handling depending on the PDF type.

### Native/selectable PDFs

PDFs containing native/selectable text are **not unnecessarily rasterized**.

The editor performs a structure-preserving PDF save and uses the compressed result only when it is actually smaller than the original.

If the resulting file would be larger, the original PDF bytes are preserved.

### Scanned/image-only PDFs

Image-only and scanned PDFs may use controlled JPEG-based image compression according to the selected compression level.

This allows scanned documents to be reduced in size while keeping native text/vector PDFs sharp and selectable.

---

## 🛠️ Technology

Built with browser-based technologies:

- HTML
- CSS
- JavaScript
- PDF.js
- pdf-lib
- fontkit
- GitHub Pages

No application server is required for the core PDF editing workflow.

---

## ▶️ Run Locally

Clone the repository and open the project through a local HTTP server.

For example, using VS Code:

1. Open the project folder.
2. Install/use **Live Server**.
3. Open `index.html` with Live Server.
4. Start editing PDFs directly in the browser.

Opening the application through a local HTTP server is recommended because browser security restrictions can affect local file loading.

---

## 🌐 Deployment

The project is deployed using GitHub Pages.

**Live application:**

https://nikhillpanchal.github.io/edit-my-pdf/

The repository contains the complete client-side application and can be deployed as a static site.

---

## 📁 Project Structure

```text
edit-my-pdf/
├── assets/
│   └── fonts/
├── css/
│   └── styles.css
├── js/
│   ├── analytics.js
│   └── app.js
├── index.html
└── README.md
