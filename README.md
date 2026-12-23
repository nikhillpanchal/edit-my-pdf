# Edit My PDF v3.5

Open the standalone HTML in a current desktop browser. For the source version, run `python -m http.server 8000 --bind 127.0.0.1` from this directory and open http://127.0.0.1:8000/. For static hosting, deploy index.html with css, js, fonts and licenses. Run `python bundle.py` from this directory to regenerate the standalone file one directory above.

For an existing v3.4 installation, replace js/app.js, css/styles.css and the complete fonts folder and refresh the browser cache. For a fresh deployment, put the contents of this folder in your site root. Keep index.html beside the js, css, fonts and licenses folders. js/tools.js handles compression and conversion. The app processes documents locally. Google Fonts may load over the internet. System fonts substitute when offline.

## Using the tools

- Select a PDF or DOCX to start compression. Results appear progressively. Original quality repacks without resizing images. Balanced and Compact automatically reduce supported image quality and dimensions. Download any finished version. Only improvements in size appear. The optional limit changes the recommendation immediately without processing again. These are measured sizes for the available settings, not an absolute minimum. Keep your original and inspect reduced images, especially scans. Masked images, some codecs and some colour spaces are skipped. Large documents take longer and may exceed browser memory.
- Fill form supports standard AcroForm text, checkbox, radio, list and dropdown fields. The sidebar mirrors controls over the page. Flatten makes the answers permanent. For scans and static forms, use the offered link to place text manually. XFA, digital signing, custom scripts and full Unicode coverage are outside this version. Rewriting signed files can invalidate signatures.
- In Edit, select a text box and use I to toggle italics. Existing text follows the detected style. New text and replacement text are written as selectable PDF text. Reopen the download in Edit and click a text run to change it. A standard viewer allows selection and copying. New text near an existing line snaps to its baseline. Drag to reposition. The app bundles Open Sans in four upright weights and Carlito in four styles. Missing fonts may be substituted with standard PDF fonts. Previously rasterized text cannot be recovered automatically. Read the export behaviour below before editing personal information. Download before leaving. A download request cannot confirm that the browser completed the save.
- PDF to Word defaults to full-page PNG pictures at the original page dimensions. This preserves the layout but text is not editable. Editable mode estimates positions, colours, heading emphasis, list dots and line spacing. Graphics on text pages are omitted. Font substitutions, columns, reading order, page breaks and tables may differ. Scans remain pictures. No OCR. Word to PDF uses image-based browser rendering. Review pagination, pictures and formatting. Convert legacy .doc files to .docx in Word first.
- Use unencrypted files. Large high-resolution files can use substantial browser memory. This build has not been audited for deployment with untrusted public uploads.

## Rotation and privacy in v3.4

- Rotation is stored per page, including when opening an already rotated PDF. Page content, annotations and new edits rotate together. Undo and redo preserve their original coordinates.
- Replacing or deleting existing text or images rebuilds the affected page background from rendered pixels, overwriting the edit regions before encoding the image. The original background on that page loses search, selection and screen-reader text. Replacement text and new text remain selectable unless flattened by a later cover. Pages without these changes retain their existing text layer.
- With Cover, drag a rectangle over the full sensitive area with a small margin. At download, the background and all edits through the last cover on that page are combined into one opaque image. Add any replacement wording after the final cover to keep that wording selectable. Affected pages can become larger.
- Keep the original separately. Check every occurrence, including other pages, images and filenames. Inspect the exported PDF and verify the result before sharing. Previously downloaded versions do not change. This is a visual editing tool with no independent redaction or security certification.


## Moving text and wrapping in v3.4

- In Select mode, click an existing line or an added box. Drag the green Move handle. To move part of a line, highlight the words and choose Split selection. Drag the new box into place immediately. The temporary position may overlap other text. Use the corner handle to set the wrap width.
- Enter finishes typing. Shift+Enter adds a line. Auto space inserts full-width rows and increases the PDF page height. The original background on that page becomes an image. Switch Auto space off to keep fixed dimensions and adjust the box manually. Inspect columns, graphics, tables and coloured headers before sharing.
- Only detected horizontal text runs can be edited. Scanned words, existing interactive form widgets, links and rotated lettering cannot be repositioned as text boxes. The editor does not paginate into new pages.
- A missing optional font falls back to a built-in PDF font where the characters are supported. Keep the bundled fonts for best results. The editor handles coincident text runs and some incorrect single-glyph mappings. It does not spell-check or remove ordinary repeated characters.
