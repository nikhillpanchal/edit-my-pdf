# Edit My PDF

[**Open Edit My PDF**](https://nikhillpanchal.github.io/edit-my-pdf/) · Free to use · No sign-up · Runs in your browser

Edit a résumé, fill a form, combine documents or convert between PDF and Word. Choose a file or drag it onto any of the six tools. Download the result to keep your changes.

## What's new in v4.0

- **Bulleted lists** – Select a text box and click **• Bullets**. Press **Enter** to continue the list, **Enter** again on an empty bullet to finish, or **Shift + Enter** for a line break without another bullet.
- **Icon selection** – Click a detected icon to move, replace or remove it. Small icons have a separate drag handle.
- **Blank pages** – In the **Pages** panel, choose **+ Blank page**. Insert up to 50 pages at a time before the first page or after any page. Match a nearby page or choose A4 or Letter.

## Choose a tool

| Tool | What you can do |
| --- | --- |
| **Edit** | Change detected text, match nearby fonts, adjust size and colour, apply bold or italics, add images and signatures, and undo or redo changes. Rotate, reorder, insert or delete pages. |
| **Merge** | Arrange multiple PDFs in the order you want and download one document. |
| **Split** | Extract selected pages into a new PDF or download each page separately. |
| **Fill form** | Complete supported PDF text fields, checkboxes, radio buttons and lists. Choose **Flatten** to make answers permanent. |
| **Compress** | Compare measured PDF or DOCX file sizes and download the version that suits your needs. |
| **Convert** | Convert PDF to Word in either of two modes, or turn a DOCX file into a PDF. |

## Editing tips

- **Move a whole line** – Click detected text or a new text box and drag **Move**. To move only a few words, highlight them, choose **Split selection** and position the new box.
- **Make room for longer text** – Drag the corner handle to set the wrapping width. **Auto space** pushes content down across the full page and can increase page height. Turn it off for fixed-size layouts or pages with multiple columns. Text does not flow onto a new page automatically.
- **Add pages from an existing file** – Use **+ Add PDF** in the Pages panel. Use **+ Blank page** for an empty sheet.
- **Save your work** – Use **Download PDF** before leaving the editor. Check the downloaded copy before sharing it. Keep your original in case you need to start over.

## Compression and conversion

Compression compares **Original quality**, **Balanced** and **Compact**. Original quality repacks the file without resizing images. Balanced and Compact reduce image detail. An optional size limit helps identify a suitable result. Already optimised files may shrink very little.

| Conversion | Best for | What to expect |
| --- | --- | --- |
| PDF → Word · Preserve layout | Keeping the page appearance | Each page becomes a picture in Word. Text inside the picture cannot be edited. |
| PDF → Word · Editable text | Revising the wording | The converter rebuilds text lines. Fonts, columns and tables can shift, and some graphics may be omitted. |
| Word → PDF | Sharing a DOCX as rendered pages | The PDF is image-based. Check page breaks and font substitutions. Text is not searchable. |

Save older Word files as `.docx` before converting or compressing them.

## Privacy and limitations

The app processes documents locally in your browser. It does not upload your files to a conversion server. The interface may request fonts from Google Fonts.

- Use unencrypted PDFs. Large documents can require substantial browser memory.
- Scanned pages and icons embedded in a single background image may require manual placement of new text or images. The editor does not perform OCR.
- On rebuilt pages, the editor adds a selectable text layer over the rendered background. Some characters, reading order, links and interactive fields may change. **Cover** can remove selection for an entire text segment. Use a dedicated redaction tool for sensitive information.
- A signature placed in the editor is a visual mark. Editing a digitally signed PDF can invalidate its signature.

## Run locally or publish on GitHub Pages

The standalone release bundles the application code, styles, required libraries and editing fonts in **`index.html`**. No build step or application server is required.

1. Open `index.html` directly in a desktop browser, or use **Open with Live Server** in VS Code.
2. To update the existing GitHub Pages site, replace `index.html` in the publishing folder and commit the change. Keep the previous commit available for rollback.
3. After deployment, refresh the live site and test a sample edit, download and reopen.

`README.md` provides the documentation shown on GitHub. Updating it alone leaves the running editor unchanged.

---

Created with ❤️ by a Tech Recruiter — free forever, for recruiters and everyone else.
