# Edit My PDF — v5

A browser-only PDF editor for GitHub Pages. The editor preserves original PDF pages as native PDF content and applies only localized edits.

## v5 rendering architecture

- Original PDF page content is never rasterized for normal editing/export.
- Existing text edits use a **hybrid replacement renderer**: the original page remains vector/native, while only replacement glyphs are rendered to a high-DPI transparent PNG and composited over a localized background cover. This avoids corrupting subsetted/CID font encodings found in many real-world PDFs.
- Browser rendering attempts to load the PDF.js-resolved source font data for visual fidelity, with a portable family fallback (`Calibri`, `Carlito`, Arial/Helvetica, etc.).
- Background covers are estimated from the surrounding pixels of the edited object rather than using hard-coded white.
- Existing PDF images, including small icons and image masks, are selectable and support remove, delete-frame, and change-image workflows.
- New annotations continue to use vector PDF text where supported; signature handwriting remains rasterized only for the signature annotation.

## Universal-PDF design principle

The editor does not assume a single resume template or a single font. Font family, weight, style, dimensions, page coordinates, and background are discovered from the current PDF at runtime. Where a PDF's internal font cannot safely encode newly typed Unicode text, the editor falls back to localized high-DPI raster replacement rather than modifying the source font or corrupting the document.

## Run

Open `index.html` through a local HTTP server such as VS Code Live Server, or deploy the folder to GitHub Pages.

All PDF processing remains client-side.


## v7 color regression fix
Replacement text color is estimated from high-contrast core glyph pixels rather than the most frequent anti-aliased pixel, preventing black text from being exported as washed-out gray while preserving genuinely colored text.


### Compression behavior
The Compress tool does not rasterize PDFs that contain native/selectable text. For those files it performs a structure-preserving pdf-lib save and only uses the result when it is actually smaller; otherwise the original bytes are returned. Image-only/scanned PDFs may use JPEG raster compression according to the selected level. This keeps text/vector PDFs sharp and selectable.
