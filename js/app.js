/* ==========================================================================
   Edit my PDF — app.js
   Everything runs client-side. pdf.js renders pages for preview;
   pdf-lib builds the final PDF bytes for download. No server involved.
   ========================================================================== */
"use strict";

const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;

/* ------------------------------------------------------------------ *
 * Small shared utilities
 * ------------------------------------------------------------------ */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

function hexToRgb01(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return { r: 0, g: 0, b: 0 };
  return { r: parseInt(m[1], 16) / 255, g: parseInt(m[2], 16) / 255, b: parseInt(m[3], 16) / 255 };
}

let toastTimer = null;
function showToast(message, duration = 3200) {
  const el = $("#toast");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, duration);
}

function downloadBytes(bytes, filename) {
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Called after every successful export, across every tool. */
function announceDownload(toolName) {
  showToast("Downloaded! Created with ❤️ by a Tech Recruiter.");
  window.trackDownload(toolName);
}

function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error("Could not read " + file.name));
    r.readAsArrayBuffer(file);
  });
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error("Could not read " + file.name));
    r.readAsDataURL(file);
  });
}

function loadImageEl(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Generic drag/drop + click-to-choose wiring for a dropzone. */
function wireDropzone(zoneEl, inputEl, onFiles) {
  zoneEl.addEventListener("dragover", (e) => { e.preventDefault(); zoneEl.classList.add("drag-over"); });
  zoneEl.addEventListener("dragleave", () => zoneEl.classList.remove("drag-over"));
  zoneEl.addEventListener("drop", (e) => {
    e.preventDefault();
    zoneEl.classList.remove("drag-over");
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    if (files.length) onFiles(files);
  });
  inputEl.addEventListener("change", () => {
    if (inputEl.files.length) onFiles(Array.from(inputEl.files));
    inputEl.value = "";
  });
}

function withErrorToast(promise, context) {
  return promise.catch((err) => {
    console.error(context, err);
    showToast("Something went wrong reading that PDF. Try another file?");
    throw err;
  });
}

/* ------------------------------------------------------------------ *
 * Router — hash-based, one <main> view per tool
 * ------------------------------------------------------------------ */
const TOOLS = ["edit", "merge", "split", "fill", "compress"];

function currentToolFromHash() {
  const h = location.hash.replace(/^#\/?/, "");
  return TOOLS.includes(h) ? h : "";
}

function renderRoute() {
  const tool = currentToolFromHash();
  $$(".view").forEach((v) => (v.hidden = true));
  if (!tool) {
    $("#view-home").hidden = false;
  } else {
    $("#view-" + tool).hidden = false;
    window.trackToolOpen(tool);
  }
  $$(".topnav a").forEach((a) => a.classList.toggle("active", a.dataset.tool === tool));
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", renderRoute);

/* ==================================================================== *
 *  SIGNATURE MODAL  (shared by the Edit tool)
 *  Returns a Promise<{dataUrl, width, height}> or null if cancelled.
 * ==================================================================== */
const SignaturePad = (() => {
  const modal = $("#sig-modal");
  const canvas = $("#sig-draw-canvas");
  const ctx = canvas.getContext("2d");
  let drawing = false, lastPt = null, hasDrawn = false;
  let resolveFn = null;

  function resizeCanvasForDPR() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#1c2530";
  }

  function clearDraw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasDrawn = false;
  }

  function ptFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return { x: t.clientX - rect.left, y: t.clientY - rect.top };
  }

  canvas.addEventListener("pointerdown", (e) => {
    drawing = true; hasDrawn = true;
    lastPt = ptFromEvent(e);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drawing) return;
    const p = ptFromEvent(e);
    ctx.beginPath();
    ctx.moveTo(lastPt.x, lastPt.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    lastPt = p;
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) =>
    canvas.addEventListener(ev, () => { drawing = false; })
  );
  $("#sig-clear-draw").addEventListener("click", clearDraw);

  // Tabs
  $$(".sig-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      $$(".sig-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      $$(".sig-panel").forEach((p) => (p.hidden = p.dataset.sigPanel !== tab.dataset.sigTab));
    });
  });

  // Type tab live preview
  const typeInput = $("#sig-type-input");
  const typePreview = $("#sig-type-preview");
  typeInput.addEventListener("input", () => { typePreview.textContent = typeInput.value; });

  // Upload tab
  let uploadedDataUrl = null;
  $("#sig-upload-input").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    uploadedDataUrl = await readFileAsDataURL(file);
    $("#sig-upload-preview").innerHTML = "";
    const img = await loadImageEl(uploadedDataUrl);
    $("#sig-upload-preview").appendChild(img);
  });

  function activeTab() {
    return $(".sig-tab.active").dataset.sigTab;
  }

  async function buildResult() {
    const tab = activeTab();
    if (tab === "draw") {
      if (!hasDrawn) return null;
      const dataUrl = canvas.toDataURL("image/png");
      const rect = canvas.getBoundingClientRect();
      return { dataUrl, width: rect.width, height: rect.height };
    }
    if (tab === "type") {
      const name = typeInput.value.trim();
      if (!name) return null;
      const off = document.createElement("canvas");
      off.width = 900; off.height = 260;
      const octx = off.getContext("2d");
      octx.clearRect(0, 0, off.width, off.height);
      octx.font = "140px 'Caveat', cursive";
      octx.fillStyle = "#1c2530";
      octx.textBaseline = "middle";
      const w = octx.measureText(name).width;
      octx.fillText(name, (off.width - w) / 2, off.height / 2 + 10);
      return { dataUrl: off.toDataURL("image/png"), width: off.width, height: off.height };
    }
    if (tab === "upload") {
      if (!uploadedDataUrl) return null;
      const img = await loadImageEl(uploadedDataUrl);
      return { dataUrl: uploadedDataUrl, width: img.naturalWidth, height: img.naturalHeight };
    }
    return null;
  }

  $("#sig-confirm").addEventListener("click", async () => {
    const result = await buildResult();
    if (!result) { showToast("Add a signature first — draw, type or upload one."); return; }
    modal.close();
    if (resolveFn) resolveFn(result);
  });
  $("#sig-cancel").addEventListener("click", () => { modal.close(); if (resolveFn) resolveFn(null); });
  $("#sig-close").addEventListener("click", () => { modal.close(); if (resolveFn) resolveFn(null); });

  return {
    open() {
      typeInput.value = ""; typePreview.textContent = "";
      uploadedDataUrl = null; $("#sig-upload-preview").innerHTML = "";
      modal.showModal();
      resizeCanvasForDPR();
      clearDraw();
      return new Promise((resolve) => { resolveFn = resolve; });
    },
  };
})();

/* ==================================================================== *
 *  EDIT TOOL — add text / image / signature, rotate / delete / reorder,
 *  merge more files in. Everything funnels into one "scratch" PDFDocument
 *  so every page the user sees is always upright (Rotate = 0) and its
 *  raw point-size always matches exactly what's on screen. That
 *  invariant is what keeps annotation placement bug-free.
 * ==================================================================== */
const EditTool = (() => {
  const state = {
    scratchDoc: null,       // pdf-lib PDFDocument — every plan page physically lives here
    scratchPdfjsDoc: null,  // pdf.js document for the same bytes, for preview rendering
    fileName: "document.pdf",
    plan: [],               // ordered [{ id, pageIndex }] — pageIndex into scratchDoc
    annotations: {},        // planEntryId -> [annotation, ...]
    scale: 1.3,             // CSS px per PDF point
    toolMode: "select",
    selectedAnnotId: null,
    pendingPlacePoint: null,
    pendingImageReplace: null,
    existingTextItems: {},      // planEntryId -> [{id, text, x, y, w, h, fontSize, fontKey}]
    existingTextEdits: {},      // planEntryId -> {itemId: {text, ...style}}
    activeTextEdit: null,
    selectedExisting: null, // { type: "text"|"image", entryId, itemId }
    existingImageItems: {},     // planEntryId -> [{id, x, y, w, h}] — images already in the source PDF
    existingImageEdits: {},     // planEntryId -> {imageId: {action, x, y, w, h, bgColor, replacementDataUrl}}
    pageAnalysisCanvases: {},   // planEntryId -> offscreen 1x raster used only for background/color sampling
    history: { undo: [], redo: [] },
  };

  // Calibri-compatible open font bundled with the app. Many recruiter/resume PDFs
  // use Calibri but the browser PDF parser may expose only a fallback font name.
  // Carlito is a portable fallback for PDFs whose original font cannot be safely
  // used for new Unicode text. When PDF.js exposes the source font bytes, the
  // browser renderer uses them for a closer visual match without embedding them.
  const bundledFontBytes = {};
  const browserFontFaceCache = new Map();
  const visiblePageCanvases = new Map();

  /* ---------------- Undo / redo ----------------
     Every editable piece of state (page order/rotation via `plan`,
     annotations, and both existing-content edit maps) is plain,
     JSON-cloneable data — none of it references the heavy scratchDoc or
     pdf.js objects directly (page rotation just points at a different,
     already-baked page index, and that old page index is never removed,
     so "undo a rotation" is simply pointing back at it). That means a
     full undo/redo stack can just be snapshots of this small slice of
     state, with no need to touch or clone the PDF documents themselves. */
  function snapshotState() {
    return JSON.stringify({
      plan: state.plan,
      annotations: state.annotations,
      existingTextEdits: state.existingTextEdits,
      existingImageEdits: state.existingImageEdits,
    });
  }
  function applySnapshot(json) {
    const snap = JSON.parse(json);
    state.plan = snap.plan;
    state.annotations = snap.annotations;
    state.existingTextEdits = snap.existingTextEdits;
    state.existingImageEdits = snap.existingImageEdits;
    // The discovered-item caches (existingTextItems/existingImageItems)
    // aren't part of the snapshot — they're derived, position-dependent
    // data keyed by page index. If a rotation is undone/redone, the plan's
    // pageIndex changes but a stale cache computed for the *other* index
    // would otherwise stick around and misplace every hit box again.
    // Clearing both forces a fresh, correct rediscovery on next render.
    state.existingTextItems = {};
    state.existingImageItems = {};
    state.selectedExisting = null;
  }
  /** Call this right BEFORE making any change worth being able to undo. */
  function pushHistory() {
    if (!state.scratchDoc) return;
    state.history.undo.push(snapshotState());
    if (state.history.undo.length > 60) state.history.undo.shift();
    state.history.redo = [];
    updateUndoRedoButtons();
  }
  function undo() {
    if (!state.history.undo.length) return;
    clearActiveTextEditor(false);
    state.history.redo.push(snapshotState());
    applySnapshot(state.history.undo.pop());
    updateUndoRedoButtons();
    renderAll();
  }
  function redo() {
    if (!state.history.redo.length) return;
    clearActiveTextEditor(false);
    state.history.undo.push(snapshotState());
    applySnapshot(state.history.redo.pop());
    updateUndoRedoButtons();
    renderAll();
  }
  function updateUndoRedoButtons() {
    const undoBtn = $("#btn-undo"), redoBtn = $("#btn-redo");
    if (undoBtn) undoBtn.disabled = state.history.undo.length === 0;
    if (redoBtn) redoBtn.disabled = state.history.redo.length === 0;
  }

  const dropzone = $("#edit-dropzone");
  const shell = $("#editor-shell");
  const pageScroll = $("#page-scroll");
  const thumbList = $("#thumb-list");
  const contextPanel = $("#context-panel");

  /* ---------------- Rotation math ----------------
     Physically bakes a page's rotation into a brand-new Rotate=0 page so
     the raw coordinate space always equals the display space. See the
     project README for the corner-mapping derivation. */
  async function bakePage(sourcePage, extraDeg) {
    const embedded = await state.scratchDoc.embedPage(sourcePage);
    const w = embedded.width, h = embedded.height;
    const norm = ((extraDeg % 360) + 360) % 360;
    let newW, newH, opts;
    if (norm === 0) { newW = w; newH = h; opts = { x: 0, y: 0, rotate: degrees(0) }; }
    else if (norm === 90) { newW = h; newH = w; opts = { x: h, y: 0, rotate: degrees(90) }; }
    else if (norm === 180) { newW = w; newH = h; opts = { x: w, y: h, rotate: degrees(180) }; }
    else { newW = h; newH = w; opts = { x: 0, y: w, rotate: degrees(270) }; }
    const newPage = state.scratchDoc.addPage([newW, newH]);
    newPage.drawPage(embedded, opts);
    return state.scratchDoc.getPageIndices().length - 1;
  }

  /** Matching transform for an annotation box when its page rotates 90°. */
  function rotateAnnotBox(a, oldW, oldH, dir) {
    let nx, ny, nw, nh;
    if (dir === "right") { // clockwise
      nx = oldH - a.y - a.h; ny = a.x; nw = a.h; nh = a.w;
    } else { // counter-clockwise
      nx = a.y; ny = oldW - a.x - a.w; nw = a.h; nh = a.w;
    }
    a.x = nx; a.y = ny; a.w = nw; a.h = nh;
  }

  async function refreshScratchPreview() {
    const bytes = await state.scratchDoc.save();
    state.scratchPdfjsDoc = await pdfjsLib.getDocument({ data: bytes }).promise;
  }

  async function addSourceFile(file, { asNewDocument }) {
    const buf = await readFileAsArrayBuffer(file);
    const bytes = new Uint8Array(buf);
    const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    if (asNewDocument) {
      state.scratchDoc = await PDFDocument.create();
      state.scratchDoc.registerFontkit(fontkit);
      state.plan = [];
      state.annotations = {};
      state.existingTextItems = {};
      state.existingTextEdits = {};
      state.activeTextEdit = null;
      state.existingImageItems = {};
      state.existingImageEdits = {};
      state.pageAnalysisCanvases = {};
      state.history = { undo: [], redo: [] };
      state.fileName = file.name;
    }
    const srcPages = srcDoc.getPages();
    for (const p of srcPages) {
      const angle = p.getRotation().angle || 0;
      const idx = await bakePage(p, angle); // normalize any intrinsic rotation too
      const entryId = uid();
      state.plan.push({ id: entryId, pageIndex: idx });
      state.annotations[entryId] = [];
      state.existingTextItems[entryId] = [];
      state.existingTextEdits[entryId] = {};
      state.existingImageItems[entryId] = [];
      state.existingImageEdits[entryId] = {};
      state.pageAnalysisCanvases[entryId] = null;
    }
    await refreshScratchPreview();
  }

  async function loadFirstFile(file) {
    try {
      await withErrorToast(addSourceFile(file, { asNewDocument: true }), "edit:load");
      dropzone.hidden = true;
      shell.hidden = false;
      $("#editor-filename").textContent = state.fileName;
      updateUndoRedoButtons();
      renderAll();
    } catch (_) { /* toast already shown */ }
  }

  /* ---------------- Rendering ---------------- */
  function pageDispSize(entry) {
    const page = state.scratchDoc.getPage(entry.pageIndex);
    return page.getSize(); // always the display size, per our baking invariant
  }

  async function renderPageCanvas(entry, canvas) {
    const pdfjsPage = await state.scratchPdfjsDoc.getPage(entry.pageIndex + 1);
    const viewport = pdfjsPage.getViewport({ scale: state.scale });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await pdfjsPage.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  }

  async function renderThumbCanvas(entry, canvas, targetWidth) {
    const pdfjsPage = await state.scratchPdfjsDoc.getPage(entry.pageIndex + 1);
    const base = pdfjsPage.getViewport({ scale: 1 });
    const scale = targetWidth / base.width;
    const viewport = pdfjsPage.getViewport({ scale });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await pdfjsPage.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  }

  function renderAnnotEl(entry, annot) {
    const el = document.createElement("div");
    const kindClass = annot.type === "text" ? "text-annot" : annot.type === "whiteout" ? "whiteout-annot" : "image-annot";
    el.className = "annot " + kindClass;
    el.dataset.id = annot.id;
    el.style.left = annot.x * state.scale + "px";
    el.style.top = annot.y * state.scale + "px";
    el.style.width = annot.w * state.scale + "px";
    if (annot.type === "image" || annot.type === "whiteout") el.style.height = annot.h * state.scale + "px";

    if (annot.type === "text") {
      el.contentEditable = "true";
      el.style.fontSize = annot.fontSize * state.scale + "px";
      el.style.color = annot.color;
      el.style.fontFamily = annot.fontKey === "hand" ? "var(--font-sign)" : annot.fontKey === "times" ? "Georgia, serif" : "Inter, sans-serif";
      el.style.fontWeight = annot.fontKey === "helvBold" ? "700" : "400";
      el.textContent = annot.text;
      el.addEventListener("input", () => { annot.text = el.textContent; });
      el.addEventListener("focus", () => { pushHistory(); selectAnnot(entry, annot, el); });
    } else if (annot.type === "whiteout") {
      el.style.background = annot.bgColor || "#fff";
    } else {
      const img = document.createElement("img");
      img.src = annot.dataUrl;
      el.appendChild(img);
    }

    const del = document.createElement("button");
    del.className = "delete-handle"; del.type = "button"; del.textContent = "✕";
    del.addEventListener("pointerdown", (e) => e.stopPropagation());
    del.addEventListener("click", (e) => {
      e.stopPropagation();
      pushHistory();
      state.annotations[entry.id] = state.annotations[entry.id].filter((a) => a.id !== annot.id);
      el.remove();
      contextPanel.hidden = true;
    });
    el.appendChild(del);

    const resize = document.createElement("div");
    resize.className = "resize-handle";
    el.appendChild(resize);

    wireDrag(el, entry, annot);
    wireResize(resize, el, entry, annot);
    el.addEventListener("pointerdown", () => selectAnnot(entry, annot, el));

    return el;
  }

  function selectAnnot(entry, annot, el) {
    $$(".annot.selected").forEach((n) => n.classList.remove("selected"));
    el.classList.add("selected");
    state.selectedAnnotId = annot.id;
    showContextPanelFor(annot);
  }

  function showContextPanelFor(annot) {
    contextPanel.hidden = false;
    if (annot.type === "whiteout") {
      contextPanel.innerHTML = `<span style="color:var(--ink-soft);font-size:.85rem">Whiteout box selected — drag to move, corner handle to resize, ✕ to remove it.</span>`;
      return;
    }
    if (annot.type !== "text") {
      contextPanel.innerHTML = `<span style="color:var(--ink-soft);font-size:.85rem">Image selected — drag to move, corner handle to resize.</span>`;
      return;
    }
    contextPanel.innerHTML = `
      <label>Font
        <select id="ctx-font">
          <option value="helv">Sans</option>
          <option value="helvBold">Sans Bold</option>
          <option value="times">Serif</option>
          <option value="hand">Handwriting</option>
        </select>
      </label>
      <label>Size <input type="number" id="ctx-size" min="6" max="96" step="1" /></label>
      <label>Color <input type="color" id="ctx-color" /></label>
    `;
    $("#ctx-font").value = annot.fontKey;
    $("#ctx-size").value = annot.fontSize;
    $("#ctx-color").value = annot.color;
    $("#ctx-font").addEventListener("change", (e) => {
      annot.fontKey = e.target.value; renderAll();
    });
    $("#ctx-size").addEventListener("input", (e) => {
      annot.fontSize = Number(e.target.value) || 14; renderAll();
    });
    $("#ctx-color").addEventListener("input", (e) => {
      annot.color = e.target.value; renderAll();
    });
  }

  function wireDrag(el, entry, annot) {
    let dragging = false, startX = 0, startY = 0, origX = 0, origY = 0;
    el.addEventListener("pointerdown", (e) => {
      if (state.toolMode !== "select" || e.target.closest(".resize-handle") || e.target.closest(".delete-handle")) return;
      dragging = true;
      pushHistory();
      startX = e.clientX; startY = e.clientY;
      origX = annot.x; origY = annot.y;
      el.setPointerCapture(e.pointerId);
      e.stopPropagation();
    });
    el.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = (e.clientX - startX) / state.scale;
      const dy = (e.clientY - startY) / state.scale;
      annot.x = origX + dx; annot.y = origY + dy;
      el.style.left = annot.x * state.scale + "px";
      el.style.top = annot.y * state.scale + "px";
    });
    el.addEventListener("pointerup", () => { dragging = false; });
  }

  function wireResize(handle, el, entry, annot) {
    let resizing = false, startX = 0, startY = 0, origW = 0, origH = 0;
    handle.addEventListener("pointerdown", (e) => {
      resizing = true;
      pushHistory();
      startX = e.clientX; startY = e.clientY;
      origW = annot.w; origH = annot.h || 24;
      handle.setPointerCapture(e.pointerId);
      e.stopPropagation();
    });
    handle.addEventListener("pointermove", (e) => {
      if (!resizing) return;
      const dw = (e.clientX - startX) / state.scale;
      const dh = (e.clientY - startY) / state.scale;
      annot.w = Math.max(20, origW + dw);
      el.style.width = annot.w * state.scale + "px";
      if (annot.type === "image" || annot.type === "whiteout") {
        annot.h = Math.max(20, origH + dh);
        el.style.height = annot.h * state.scale + "px";
      } else {
        annot.h = el.getBoundingClientRect().height / state.scale;
      }
      e.stopPropagation();
    });
    handle.addEventListener("pointerup", () => { resizing = false; });
  }


  /* ---------------- Existing PDF text editing ----------------
     We never redraw the whole page.  An existing text item is replaced
     only inside its own bounding box at export time.  That keeps every
     other glyph, weight, spacing, line and graphic exactly as supplied by
     the original PDF.  The replacement font is inferred from pdf.js's
     font name and sized from the original text transform. */
  function inferFontKey(fontName = "") {
    const n = String(fontName || "").toLowerCase();
    const bold = /bold|black|heavy|demi|semibold/.test(n);
    const italic = /italic|oblique/.test(n);
    // Prefer explicit Calibri/Carlito names first. Some PDFs expose an opaque
    // internal font id while pdf.js fallbackName may misleadingly say Times-Roman.
    // For resume-style sans text, Calibri is the most common match here.
    if (/calibri|carlito/.test(n)) {
      if (bold && italic) return "carlitoBoldItalic";
      if (bold) return "carlitoBold";
      if (italic) return "carlitoItalic";
      return "carlito";
    }
    if (/times|new\s*roman|georgia|cambria|garamond/.test(n)) return "times";
    if (/\bserif\b/.test(n) && !/sans[- ]?serif/.test(n)) return "times";
    if (/courier|consolas|mono/.test(n)) return "courier";
    if (/arial|helvetica|liberation\s*sans|sans/.test(n)) {
      if (bold && italic) return "helvBoldOblique";
      if (bold) return "helvBold";
      if (italic) return "helvOblique";
      return "helv";
    }
    // Calibri/Carlito family. This is also the safe fallback for opaque
    // embedded font identifiers when font bytes cannot be recovered.
    if (bold && italic) return "carlitoBoldItalic";
    if (bold) return "carlitoBold";
    if (italic) return "carlitoItalic";
    return "carlito";
  }

  async function discoverTextItems(entry) {
    if (state.existingTextItems[entry.id]?.length) return state.existingTextItems[entry.id];
    const page = await state.scratchPdfjsDoc.getPage(entry.pageIndex + 1);
    // disableCombineTextItems is intentionally true: pdf.js's default
    // combining heuristic merges nearby text runs that sit on the same
    // line — including runs that use different fonts, weights or sizes
    // (e.g. a bold job title followed by a plain date on the same row) —
    // and reports the *combined* run under a single style. That's what
    // was making an edited date appear in the wrong, oversized, bold
    // font: it had inherited the job title's styling. Disabling combining
    // means every item keeps its own exact font/size, at the cost of a
    // line occasionally being split into a couple of separately-clickable
    // pieces where its styling actually changes.
    const content = await page.getTextContent({ normalizeWhitespace: false, disableCombineTextItems: true });
    // pdf.js text positions are in PDF space: y measured bottom-up from the
    // page's bottom edge. Every on-screen position in this app (canvas,
    // overlays, annotations) is top-down instead, so every item's baseline
    // has to be flipped against the page height before it's usable as a
    // CSS "top" value. Skipping this flip was the bug: it made each hit
    // box land as far below its real line as it should have landed above
    // it (and vice versa), so clicking one line opened the editor over an
    // unrelated line elsewhere on the page.
    const { height: ph } = pageDispSize(entry);
    const items = [];
    for (let i = 0; i < content.items.length; i++) {
      const item = content.items[i];
      const text = (item.str || "");
      if (!text.trim() || !item.transform) continue;
      const fs = Math.min(96, Math.max(4, Math.hypot(item.transform[0], item.transform[1])));
      const angle = Math.atan2(item.transform[1], item.transform[0]);
      // The editor currently handles horizontal text as Sejda-style inline replacement.
      if (Math.abs(angle) > 0.08) continue;
      const x = item.transform[4];
      const baselineY = item.transform[5]; // distance up from the page's bottom edge
      const ascent = fs * 0.88;
      const h = Math.max(item.height || fs * 1.15, fs * 1.05);
      const y = (ph - baselineY) - ascent; // flipped: distance down from the page's top edge
      const w = Math.max(item.width || 1, 2) + 2; // a hair of breathing room so glyph edges never clip
      let pdfFont = null;
      try { pdfFont = item.fontName ? page.commonObjs.get(item.fontName) : null; } catch (_) {}
      const rawNames = [item.fontName, pdfFont?.name, pdfFont?.loadedName].filter(Boolean).join(" ");
      const fallbackNames = [pdfFont?.fallbackName].filter(Boolean).join(" ");
      const realName = /[A-Za-z]{3,}/.test(rawNames) ? rawNames : fallbackNames;
      const fontData = pdfFont?.data || pdfFont?.file || pdfFont?.fontData || null;
      const pdfStyle = content.styles?.[item.fontName] || null;
      const pdfFamily = pdfStyle?.fontFamily || pdfFont?.fallbackName || pdfFont?.name || "";

      // PDF.js often exposes only a generic fallback family ("serif",
      // "sans-serif") for subsetted/CID fonts. When the converted font bytes
      // are available, ask fontkit for the actual family metadata instead of
      // trusting that generic CSS fallback. This is the key distinction between
      // a document-aware renderer and a hard-coded resume-specific renderer.
      let embeddedFontFamily = "";
      let embeddedFontSubfamily = "";
      try {
        if (fontData && window.fontkit?.create) {
          const parsedFont = window.fontkit.create(fontData instanceof Uint8Array ? fontData : new Uint8Array(fontData));
          embeddedFontFamily = parsedFont.familyName || parsedFont.fullName || "";
          embeddedFontSubfamily = parsedFont.subfamilyName || "";
        }
      } catch (_) {}

      const familyEvidence = `${embeddedFontFamily} ${embeddedFontSubfamily} ${realName} ${pdfFont?.name || ""} ${pdfFont?.loadedName || ""} ${pdfFamily}`;
      const fontKey = inferFontKey(familyEvidence);

      // browserFamily is derived from explicit font evidence only. Generic
      // pdf.js values such as "serif" must never turn a Calibri/Carlito PDF
      // into a Georgia replacement.
      const explicitFamilyEvidence = `${embeddedFontFamily} ${embeddedFontSubfamily} ${realName} ${pdfFont?.name || ""} ${pdfFont?.loadedName || ""}`;
      const browserFamily = /times(?:new\s*roman)?|georgia|cambria|garamond/i.test(explicitFamilyEvidence)
        ? "Georgia, 'Times New Roman', serif"
        : /courier|consolas|mono/i.test(explicitFamilyEvidence)
          ? "'Courier New', monospace"
          : /arial|helvetica|liberation\s*sans/i.test(explicitFamilyEvidence)
            ? "Arial, Helvetica, sans-serif"
            : /calibri|carlito/i.test(explicitFamilyEvidence)
              ? "Carlito, Calibri, Arial, Helvetica, sans-serif"
              : fontKey === "times"
                ? "Georgia, 'Times New Roman', serif"
                : fontKey === "courier"
                  ? "'Courier New', monospace"
                  : fontKey === "helv" || fontKey === "helvBold" || fontKey === "helvOblique" || fontKey === "helvBoldOblique"
                    ? "Arial, Helvetica, sans-serif"
                    : "Carlito, Calibri, Arial, Helvetica, sans-serif";
      items.push({
        id: "txt-" + i,
        text,
        x, y, w, h,
        fontSize: fs,
        fontKey,
        fontName: item.fontName || "",
        pdfFamily,
        embeddedFontFamily,
        embeddedFontSubfamily,
        browserFamily,
        fontData,
        baselineY,
      });
    }
    state.existingTextItems[entry.id] = items;
    return items;
  }

  /* ---------------- Existing PDF image discovery ----------------
     Every image draw op places a unit square [0,1]x[0,1] transformed by
     whatever the current transformation matrix is at that point in the
     content stream — so walking the operator list while tracking the CTM
     (through save/restore, cm, and nested Form XObjects, exactly the way
     our own baked/rotated pages are stored) gives an accurate bounding box
     for each image without needing to touch pdf-lib at all. Tiny images
     (bullets, icons, dividers) are skipped so only meaningful pictures —
     like a profile photo — become clickable. */
  function matMul(A, B) {
    const [a1, b1, c1, d1, e1, f1] = A, [a2, b2, c2, d2, e2, f2] = B;
    return [
      a1 * a2 + b1 * c2, a1 * b2 + b1 * d2,
      c1 * a2 + d1 * c2, c1 * b2 + d1 * d2,
      e1 * a2 + f1 * c2 + e2, e1 * b2 + f1 * d2 + f2,
    ];
  }

  async function getPageAnalysisCanvas(entry) {
    if (state.pageAnalysisCanvases[entry.id]) return state.pageAnalysisCanvases[entry.id];
    const page = await state.scratchPdfjsDoc.getPage(entry.pageIndex + 1);
    const analysisScale = 4;
    const viewport = page.getViewport({ scale: analysisScale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.ceil(viewport.width));
    canvas.height = Math.max(1, Math.ceil(viewport.height));
    await page.render({ canvasContext: canvas.getContext("2d", { willReadFrequently: true }), viewport }).promise;
    state.pageAnalysisCanvases[entry.id] = canvas;
    state.pageAnalysisScales[entry.id] = analysisScale;
    return canvas;
  }

  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  }

  async function sampleBackgroundColor(entry, x, y, w, h, pad = 4) {
    // Estimate the background from small patches immediately outside each
    // edge. Using four local patches instead of a large ring prevents a
    // nearby white page region from winning when the target sits inside a
    // colored sidebar/card.
    try {
      const visible = visiblePageCanvases.get(entry.id);
      const canvas = visible || await getPageAnalysisCanvas(entry);
      const factor = visible ? state.scale : (state.pageAnalysisScales[entry.id] || 4);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const sx = x * factor, sy = y * factor, sw = Math.max(1, w * factor), sh = Math.max(1, h * factor);
      const thickness = Math.max(2, Math.min(6, pad * factor));
      const patches = [
        [sx - thickness, sy + sh * 0.2, thickness, sh * 0.6],
        [sx + sw, sy + sh * 0.2, thickness, sh * 0.6],
        [sx + sw * 0.2, sy - thickness, sw * 0.6, thickness],
        [sx + sw * 0.2, sy + sh, sw * 0.6, thickness],
      ];
      const samples = [];
      for (const [px, py, pw, ph] of patches) {
        const x0 = Math.max(0, Math.floor(px)), y0 = Math.max(0, Math.floor(py));
        const x1 = Math.min(canvas.width, Math.ceil(px + pw)), y1 = Math.min(canvas.height, Math.ceil(py + ph));
        if (x1 <= x0 || y1 <= y0) continue;
        const d = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] >= 220) samples.push([d[i], d[i + 1], d[i + 2]]);
        }
      }
      if (!samples.length) return "#ffffff";

      // Quantize and choose the most locally stable fill.
      const counts = new Map();
      for (const [r, g, b] of samples) {
        const qr = Math.round(r / 4) * 4, qg = Math.round(g / 4) * 4, qb = Math.round(b / 4) * 4;
        const key = `${qr},${qg},${qb}`;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
      const [key] = ranked[0];
      return rgbToHex(...key.split(",").map(Number));
    } catch (_) {
      return "#ffffff";
    }
  }

  async function sampleTextColor(entry, item, bgColor) {
    // Recover the actual source ink colour from a high-resolution render of
    // the untouched PDF page. Sampling at 4x avoids the common PDF.js
    // anti-aliasing failure where a black font has no pure-black pixels at
    // 100% and gets incorrectly classified as gray.
    try {
      const visible = visiblePageCanvases.get(entry.id);
      const canvas = visible || await getPageAnalysisCanvas(entry);
      const factor = visible ? state.scale : (state.pageAnalysisScales[entry.id] || 4);
      const x = Math.max(0, Math.floor(item.x * factor));
      const y = Math.max(0, Math.floor(item.y * factor));
      const w = Math.min(canvas.width - x, Math.ceil(item.w * factor));
      const h = Math.min(canvas.height - y, Math.ceil(item.h * factor));
      if (w <= 0 || h <= 0) return "#000000";

      const bgMatch = String(bgColor || "#ffffff").match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
      if (!bgMatch) return "#000000";
      const br = parseInt(bgMatch[1], 16), bgc = parseInt(bgMatch[2], 16), bb = parseInt(bgMatch[3], 16);
      const bgLum = (0.2126 * br + 0.7152 * bgc + 0.0722 * bb) / 255;

      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const data = ctx.getImageData(x, y, w, h).data;
      const pixels = [];

      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 220) continue;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        const contrast = Math.abs(lum - bgLum);
        if (contrast >= 0.10) pixels.push({ r, g, b, contrast });
      }

      if (!pixels.length) return "#000000";

      // Use the strongest-contrast tail, not the most frequent antialiased
      // pixels. This is robust for black, dark gray, dark blue, white-on-dark,
      // and other high-contrast text.
      pixels.sort((a, b) => b.contrast - a.contrast);
      const take = Math.max(8, Math.ceil(pixels.length * 0.08));
      const core = pixels.slice(0, take);

      let sr = 0, sg = 0, sb = 0, sw = 0;
      for (const p of core) {
        const weight = Math.pow(Math.max(0.001, p.contrast), 4);
        sr += p.r * weight; sg += p.g * weight; sb += p.b * weight; sw += weight;
      }
      let r = sr / sw, g = sg / sw, b = sb / sw;

      // Neutral near-black source text should stay truly black. This also
      // removes the last 20–60 RGB "washed gray" artefact from small fonts.
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      if (max < 55 && (max - min) < 10) return "#000000";

      // Snap very light near-white text to white when the source is on a dark
      // background; otherwise preserve the measured colour.
      if (min > 220 && (max - min) < 14) return "#ffffff";
      return rgbToHex(r, g, b);
    } catch (_) {
      return "#000000";
    }
  }

  async function discoverImageItems(entry) {
    if (state.existingImageItems[entry.id]?.length) return state.existingImageItems[entry.id];
    try {
      const page = await state.scratchPdfjsDoc.getPage(entry.pageIndex + 1);
      const opList = await page.getOperatorList();
      const OPS = pdfjsLib.OPS;
      const { height: ph } = pageDispSize(entry);
      const IDENTITY = [1, 0, 0, 1, 0, 0];
      let cur = IDENTITY;
      const stack = [];
      const items = [];
      for (let i = 0; i < opList.fnArray.length; i++) {
        const fn = opList.fnArray[i];
        const args = opList.argsArray[i];
        if (fn === OPS.save) {
          stack.push(cur);
        } else if (fn === OPS.restore) {
          cur = stack.pop() || IDENTITY;
        } else if (fn === OPS.transform) {
          cur = matMul(args, cur);
        } else if (fn === OPS.paintFormXObjectBegin) {
          stack.push(cur);
          if (args && args[0]) cur = matMul(args[0], cur);
        } else if (fn === OPS.paintFormXObjectEnd) {
          cur = stack.pop() || cur;
        } else if (fn === OPS.paintImageXObject || fn === OPS.paintImageXObjectRepeat || fn === OPS.paintInlineImageXObject || fn === OPS.paintImageMaskXObject || fn === OPS.paintImageMaskXObjectRepeat) {
          const corners = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => [
            cur[0] * x + cur[2] * y + cur[4],
            cur[1] * x + cur[3] * y + cur[5],
          ]);
          const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
          const minX = Math.min(...xs), maxX = Math.max(...xs);
          const minYup = Math.min(...ys), maxYup = Math.max(...ys);
          const w = maxX - minX, h = maxYup - minYup;
          // Small raster icons (email, phone, pin, LinkedIn, etc.) are real
          // PDF image objects too, so they must remain selectable. Ignore
          // only sub-4pt noise such as tiny rendering artifacts.
          if (w < 4 || h < 4) continue;
          items.push({ id: "img-" + i, x: minX, y: ph - maxYup, w, h });
        }
      }
      state.existingImageItems[entry.id] = items;
      return items;
    } catch (err) {
      console.warn("Could not detect images on this page", err);
      state.existingImageItems[entry.id] = [];
      return [];
    }
  }

  function imageActionRegion(item, edit) {
    if (!edit || edit.action === "remove") return item;
    const extra = edit.action === "delete-frame" ? 3 : 0;
    return { x: item.x - extra, y: item.y - extra, w: item.w + extra * 2, h: item.h + extra * 2 };
  }

  function renderExistingImageHits(entry, overlay) {
    return discoverImageItems(entry).then((items) => {
      const edits = state.existingImageEdits[entry.id] || {};

      const showImageContext = async (item, hit, existingEdit = null, knownBg = null) => {
        $$(".pdf-image-hit.selected, .pdf-image-patch.selected").forEach((n) => n.classList.remove("selected"));
        hit.classList.add("selected");
        state.selectedExisting = { type: "image", entryId: entry.id, itemId: item.id };

        const bgColor = knownBg || existingEdit?.bgColor || await sampleBackgroundColor(entry, item.x, item.y, item.w, item.h, Math.min(5, Math.max(2, Math.min(item.w, item.h) / 3)));
        contextPanel.hidden = false;
        contextPanel.innerHTML = `
          <span class="context-copy">${existingEdit?.action === "replace" ? "Replacement image selected." : "Existing image/icon selected."}</span>
          <button type="button" class="btn btn-ghost btn-sm" id="ctx-remove-existing-image">Remove image</button>
          <button type="button" class="btn btn-ghost btn-sm" id="ctx-delete-existing-frame">Delete frame</button>
          <button type="button" class="btn btn-primary btn-sm" id="ctx-change-existing-image">Change image</button>
          ${existingEdit ? `<button type="button" class="btn btn-ghost btn-sm" id="ctx-restore-existing-image">Restore original</button>` : ""}`;

        const saveAction = (action, replacementDataUrl = null, replacementWidth = null, replacementHeight = null) => {
          pushHistory();
          state.existingImageEdits[entry.id][item.id] = {
            ...(state.existingImageEdits[entry.id][item.id] || {}),
            action,
            x: item.x, y: item.y, w: item.w, h: item.h,
            bgColor,
            replacementDataUrl,
            replacementWidth,
            replacementHeight,
          };
          state.selectedExisting = null;
          contextPanel.hidden = true;
          renderAll();
        };

        $("#ctx-remove-existing-image").addEventListener("click", () => saveAction("remove"));
        $("#ctx-delete-existing-frame").addEventListener("click", () => saveAction("delete-frame"));
        $("#ctx-change-existing-image").addEventListener("click", () => {
          state.pendingImageReplace = { entryId: entry.id, itemId: item.id, item, bgColor };
          $("#editor-image-input").click();
        });
        if (existingEdit) {
          $("#ctx-restore-existing-image")?.addEventListener("click", () => {
            pushHistory();
            delete state.existingImageEdits[entry.id][item.id];
            state.selectedExisting = null;
            contextPanel.hidden = true;
            renderAll();
          });
        }
      };

      for (const item of items) {
        const edit = edits[item.id];
        if (edit) {
          const patch = document.createElement("button");
          patch.type = "button";
          patch.className = "pdf-image-patch" + (edit.action === "replace" ? " pdf-image-replacement" : "");
          patch.title = edit.action === "replace" ? "Click to edit this replacement image" : "Click to restore this image";
          const region = imageActionRegion(item, edit);
          const wPx = region.w * state.scale, hPx = region.h * state.scale;
          patch.style.left = region.x * state.scale + "px";
          patch.style.top = region.y * state.scale + "px";
          patch.style.width = wPx + "px";
          patch.style.height = hPx + "px";
          patch.style.background = edit.bgColor || "#fff";
          if (edit.action === "replace" && edit.replacementDataUrl) {
            patch.innerHTML = `<img src="${edit.replacementDataUrl}" alt="Replacement image">`;
            patch.addEventListener("click", (e) => {
              e.stopPropagation();
              showImageContext(item, patch, edit, edit.bgColor);
            });
          } else {
            patch.textContent = wPx > 90 && hPx > 28 ? (edit.action === "delete-frame" ? "Restore frame" : "Restore image") : "↺";
            patch.classList.toggle("pdf-image-patch-compact", !(wPx > 90 && hPx > 28));
            patch.addEventListener("click", (e) => {
              e.stopPropagation();
              pushHistory();
              delete state.existingImageEdits[entry.id][item.id];
              state.selectedExisting = null;
              contextPanel.hidden = true;
              renderAll();
            });
          }
          overlay.appendChild(patch);
          continue;
        }

        const hit = document.createElement("div");
        hit.className = "pdf-image-hit";
        hit.title = "Click to select this image or icon";
        hit.style.left = item.x * state.scale + "px";
        hit.style.top = item.y * state.scale + "px";
        hit.style.width = item.w * state.scale + "px";
        hit.style.height = item.h * state.scale + "px";
        hit.tabIndex = 0;
        const selectImage = (e) => {
          e.stopPropagation();
          showImageContext(item, hit);
        };
        hit.addEventListener("click", selectImage);
        hit.addEventListener("pointerdown", (e) => e.stopPropagation());
        hit.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectImage(e); }
          else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); selectImage(e); }
        });
        overlay.appendChild(hit);
      }
    });
  }

  function clearActiveTextEditor(commit = true) {
    const active = state.activeTextEdit;
    if (!active) return;
    if (commit && active.input) {
      const value = active.input.isContentEditable ? active.input.textContent : active.input.value;
      // If this was already an edited item, keeping the same value must keep
      // the edit record — otherwise pressing Enter a second time would
      // silently restore the original PDF text.
      if (value !== active.originalText || active.hadExistingEdit) {
        state.existingTextEdits[active.entry.id][active.item.id] = {
          ...active.editMeta,
          itemId: active.item.id,
          text: value,
        };
      } else {
        delete state.existingTextEdits[active.entry.id][active.item.id];
      }
    }
    active.input?.remove();
    active.liveMask?.remove();
    active.hit?.classList.remove("editing");
    state.activeTextEdit = null;
  }

  const measureCanvas = document.createElement("canvas");
  const measureCtx = measureCanvas.getContext("2d");
  function measureTextWidthPx(text, cssFont) {
    measureCtx.font = cssFont;
    return measureCtx.measureText(text || " ").width;
  }

  // Find the amount of horizontal space actually available for an edited PDF
  // text item before the next visual text object on the same baseline. This
  // prevents longer replacements such as "Sr. Technical Recruiter" from
  // colliding with the following employer/company text.
  function getInlineEditBounds(entry, item) {
    const items = state.existingTextItems[entry.id] || [];
    const cy = item.y + item.h / 2;
    const yTol = Math.max(2.5, item.fontSize * 0.65);
    // Do not require the next object to share the same font. PDF resumes and
    // forms commonly place a bold title on the left and a differently-sized
    // date/value on the right. That filter caused longer replacements to be
    // clipped at the original fragment width.
    const sameLine = items
      .filter((it) => it.id !== item.id)
      .filter((it) => Math.abs((it.y + it.h / 2) - cy) <= yTol)
      .sort((a, b) => a.x - b.x);
    const selfRight = item.x + item.w;
    const next = sameLine.find((it) => it.x >= selfRight - 0.5);
    const pageWidth = pageDispSize(entry).width;
    const right = next ? Math.max(selfRight, next.x - 1.5) : pageWidth - 1.5;
    return { next, maxWidth: Math.max(item.w, right - item.x), right };
  }

  function getTextClusterText(entry, target) {
    const cluster = getTextLineCluster(entry, target);
    if (cluster.length === 1) return cluster[0].text || "";
    let out = "";
    for (let i = 0; i < cluster.length; i++) {
      const cur = cluster[i];
      if (i > 0) {
        const prev = cluster[i - 1];
        const gap = cur.x - (prev.x + prev.w);
        if (!/[\s]$/.test(out) && !/^[\s]/.test(cur.text || "") && gap > Math.max(0.75, target.fontSize * 0.12)) out += " ";
      }
      out += cur.text || "";
    }
    return out;
  }

  function awaitNextRender() {
    // renderAll is async; deliberately kick it after the edit record has been
    // committed so the visible patch is built from the new value immediately.
    renderAll().catch((err) => console.error("Could not refresh text edit", err));
  }

  function beginExistingTextEdit(entry, item, hit, overlay) {
    // Commit any still-open edit first, so the history snapshot below
    // reflects that committed change — otherwise undoing this new edit
    // would also silently discard the previous one.
    clearActiveTextEditor(true);
    pushHistory();
    const input = document.createElement("div");
    input.className = "existing-text-editor";
    input.contentEditable = "true";
    input.setAttribute("role", "textbox");
    const edit = state.existingTextEdits[entry.id][item.id];
    const originalItem = state.existingTextItems[entry.id]?.find((x) => x.id === item.id) || item;
    const clusterText = getTextClusterText(entry, originalItem);
    const originalText = edit?.originalText || clusterText || originalItem.text;
    input.textContent = edit?.text ?? originalText;

    const { fontWeight, fontStyle, fontFamily } = fontCssFor(item);
    const fontSizePx = item.fontSize * state.scale;
    const cssFont = `${fontStyle} ${fontWeight} ${fontSizePx}px ${fontFamily}`;
    const inlineBounds = getInlineEditBounds(entry, item);
    const maxInlineWidthPx = Math.max(item.w, inlineBounds.maxWidth) * state.scale;
    const minWidthPx = Math.max(item.w, 24) * state.scale;

    input.style.left = (item.x * state.scale) + "px";
    input.style.top = (item.y * state.scale) + "px";
    input.style.height = Math.max(item.h, item.fontSize * 1.25) * state.scale + "px";
    input.style.fontSize = fontSizePx + "px";
    input.style.fontWeight = fontWeight;
    input.style.fontStyle = fontStyle;
    input.style.fontFamily = fontFamily;
    input.style.lineHeight = "1.05";
    input.style.color = "#111";
    input.style.background = "rgba(255,255,255,.98)";
    input.style.border = "1px solid var(--accent)";
    input.style.padding = "0 1px";
    input.style.margin = "0";
    input.style.resize = "none";
    input.style.overflow = "hidden"; // single-line contenteditable: never show native textarea scrollbars
    input.spellcheck = false;

    // Grow the box to fit whatever's typed, instead of clipping or
    // silently horizontal-scrolling the text out of view (which is what
    // made an edit look like garbled, truncated text sitting over the
    // wrong content).
    function grow() {
      const text = input.textContent || "";
      const measured = measureTextWidthPx(text, `${fontStyle} ${fontWeight} ${fontSizePx}px ${fontFamily}`);
      // Never clip the active editor. It may temporarily extend into blank
      // page space while the user types; the committed renderer performs the
      // real collision-safe fit against the next PDF object.
      input.style.fontSize = fontSizePx + "px";
      input.style.width = Math.max(minWidthPx, measured + 12) + "px";
    }
    grow();

    // Mask the ORIGINAL PDF glyphs while the user is typing. A PDF can split
    // one visual word/label into several text items (for example "Project"
    // and "Coordinator"). The editor must hide the whole contiguous source
    // run, otherwise the tail of the neighbouring fragment remains visible
    // behind the replacement ("Project Manager" + "tor").
    //
    // This mask is intentionally a LIVE-preview-only layer. The export path
    // continues to use renderEditedTextRegion(), so this does not change the
    // proven PDF output behaviour.
    const liveCluster = getTextLineCluster(entry, item);
    const liveMaskX = Math.max(0, Math.min(...liveCluster.map((it) => it.x)) - 1.5);
    const liveMaskRight = Math.max(...liveCluster.map((it) => it.x + it.w)) + 1.5;
    const liveMaskY = Math.max(0, Math.min(...liveCluster.map((it) => it.y)) - 1.5);
    const liveMaskBottom = Math.max(...liveCluster.map((it) => it.y + it.h)) + 1.5;
    const liveMask = document.createElement("div");
    liveMask.className = "existing-text-live-mask";
    liveMask.style.left = liveMaskX * state.scale + "px";
    liveMask.style.top = liveMaskY * state.scale + "px";
    liveMask.style.width = Math.max(1, liveMaskRight - liveMaskX) * state.scale + "px";
    liveMask.style.height = Math.max(1, liveMaskBottom - liveMaskY) * state.scale + "px";
    liveMask.style.background = edit?.bgColor || "#ffffff";
    overlay.appendChild(liveMask);
    overlay.appendChild(input);
    hit.classList.add("editing");
    ensureBrowserFontFace(item).then(() => {
      if (state.activeTextEdit?.input !== input) return;
      const next = fontCssFor(item);
      input.style.fontFamily = next.fontFamily;
      input.style.fontWeight = next.fontWeight;
      input.style.fontStyle = next.fontStyle;
      grow();
    });
    state.activeTextEdit = { entry, item, hit, input, liveMask, originalText, hadExistingEdit: !!edit, editMeta: edit || {
      x: item.x, y: item.y, w: item.w, h: item.h, fontSize: item.fontSize, fontKey: item.fontKey,
      fontName: item.fontName, fontFamily: item.fontFamily, baselineY: item.baselineY, originalText,
      clusterText: originalText, originalX: item.x, originalY: item.y, originalW: item.w, originalH: item.h,
      textColor: null, bgColor: null,
    } };
    // Capture the original text/background appearance once, from the rendered PDF.
    // This is analysis only; the exported PDF remains vector/native.
    sampleBackgroundColor(entry, item.x, item.y, item.w, item.h).then(async (bgColor) => {
      const textColor = await sampleTextColor(entry, item, bgColor);
      if (state.activeTextEdit?.input !== input) return;
      state.activeTextEdit.editMeta.bgColor = bgColor;
      state.activeTextEdit.editMeta.textColor = textColor;
      input.style.background = bgColor;
      input.style.color = textColor;
      liveMask.style.background = bgColor;
    });
    input.focus();
    // A click on an existing PDF text object should behave like a normal PDF
    // editor: select the whole logical text run so typing replaces it instead
    // of accidentally appending/replacing only one internal PDF fragment.
    const selectAllEditorText = () => {
      input.focus();
      const range = document.createRange();
      range.selectNodeContents(input);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    };
    selectAllEditorText();
    input.addEventListener("input", grow);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        clearActiveTextEditor(true);
        awaitNextRender();
      } else if (e.key === "Escape") {
        e.preventDefault();
        clearActiveTextEditor(false);
        renderAll();
      }
    });
    input.addEventListener("paste", (e) => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData("text/plain");
      document.execCommand("insertText", false, text.replace(/[\r\n]+/g, " "));
    });
    input.addEventListener("blur", () => {
      if (state.activeTextEdit?.input === input) {
        clearActiveTextEditor(true);
        renderAll();
      }
    });
  }

  function fontCssFor(item) {
    const key = String(item.fontKey || "carlito");
    const fontWeight = /Bold/.test(key) ? "700" :  /Black|Heavy|Demi|SemiBold/i.test(item.pdfFamily || "") ? "700" : "400";
    const fontStyle = /Oblique|Italic/.test(key) || /italic|oblique/i.test(item.pdfFamily || "") ? "italic" : "normal";
    const fontFamily = item.browserFontFaceFamily
      ? `'${item.browserFontFaceFamily}', ${item.browserFamily || "Calibri, Carlito, Arial, Helvetica, sans-serif"}`
      : (item.browserFamily || "Calibri, Carlito, Arial, Helvetica, sans-serif");
    return { fontWeight, fontStyle, fontFamily };
  }

  async function ensureBrowserFontFace(item, text = "") {
    // Use the PDF.js-resolved font ONLY inside the browser canvas renderer.
    // We never embed this font back into the PDF. This gives us the closest
    // possible visual match to the source document while avoiding the CID/
    // subset-font encoding problems that occur when pdf-lib writes new text
    // with the source PDF font.
    if (item.browserFontFaceFamily) return item.browserFontFaceFamily;
    if (!item.fontData || typeof FontFace === "undefined" || !document.fonts) return null;

    try {
      let bytes;
      if (item.fontData instanceof Uint8Array) bytes = item.fontData;
      else if (item.fontData instanceof ArrayBuffer) bytes = new Uint8Array(item.fontData);
      else if (item.fontData?.buffer instanceof ArrayBuffer) bytes = new Uint8Array(item.fontData.buffer);
      else bytes = new Uint8Array(item.fontData);
      if (!bytes?.byteLength) return null;

      // A subsetted font may not contain newly typed characters. Do not use it
      // for a replacement when even one code point is missing; fall back to a
      // known Unicode-compatible family instead.
      if (text && window.fontkit?.create) {
        try {
          const parsed = window.fontkit.create(bytes);
          for (const ch of [...String(text)]) {
            const cp = ch.codePointAt(0);
            if (cp != null && !parsed.hasGlyphForCodePoint(cp)) return null;
          }
        } catch (_) {
          // Coverage analysis is best-effort; FontFace.load below remains the
          // final capability check.
        }
      }

      const keyBase = String(item.fontName || item.embeddedFontFamily || "pdf-font")
        .replace(/[^a-z0-9_-]/gi, "_").slice(0, 40);
      const key = `PdfSourceFont_${keyBase}_${bytes.byteLength}`;
      if (browserFontFaceCache.has(key)) {
        item.browserFontFaceFamily = key;
        return key;
      }

      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      const weight = /Bold|Black|Heavy|Demi|SemiBold/i.test(item.fontKey || item.pdfFamily || "") ? "700" : "400";
      const style = /Italic|Oblique/i.test(item.fontKey || item.pdfFamily || "") ? "italic" : "normal";
      const face = new FontFace(key, buffer, { weight, style });
      const loaded = await face.load();
      document.fonts.add(loaded);
      browserFontFaceCache.set(key, loaded);
      item.browserFontFaceFamily = key;
      return key;
    } catch (_) {
      return null;
    }
  }

  /** A plain, non-editable button that sits invisibly over an unedited
   *  piece of original PDF text — click it to open the editor. */
  function renderTextHit(entry, item, overlay) {
    const hit = document.createElement("button");
    hit.type = "button";
    hit.className = "pdf-text-hit";
    hit.title = "Click to edit this text";
    hit.dataset.textId = item.id;
    hit.style.left = item.x * state.scale + "px";
    hit.style.top = item.y * state.scale + "px";
    hit.style.width = Math.max(item.w, 3) * state.scale + "px";
    hit.style.height = Math.max(item.h, item.fontSize) * state.scale + "px";
    hit.addEventListener("click", (e) => {
      e.stopPropagation();
      state.selectedExisting = { type: "text", entryId: entry.id, itemId: item.id };
      beginExistingTextEdit(entry, item, hit, overlay);
    });
    return hit;
  }

  /** Once a piece of original text has been edited, show the *result*
   *  right there in the live preview — a white patch with the new text —
   *  instead of silently doing nothing until the file is downloaded.
   *  This mirrors exactly what buildOutputDoc() will bake into the export. */
  async function renderTextPatch(entry, edit, overlay) {
    // IMPORTANT: the committed live preview must use the exact same localized
    // rendering pipeline as the exported PDF. A DOM text patch looks tempting,
    // but it has different font metrics, alignment, anti-aliasing and overflow
    // behaviour from the PDF export. That is what caused the visible
    // "Managertor" and overlapping date regressions.
    const patch = document.createElement("button");
    patch.type = "button";
    patch.className = "pdf-text-patch pdf-text-patch-image";
    patch.title = "Click to edit this text again";
    patch.setAttribute("aria-label", `Edited text: ${edit.text || "blank"}`);
    patch.style.padding = "0";
    patch.style.margin = "0";
    patch.style.border = "0";
    patch.style.background = "transparent";
    patch.style.overflow = "visible";

    const original = state.existingTextItems[entry.id]?.find((x) => x.id === edit.itemId) || edit;
    try {
      const rendered = await renderEditedTextRegion(entry, original, edit);
      patch.style.left = rendered.x * state.scale + "px";
      patch.style.top = rendered.y * state.scale + "px";
      patch.style.width = Math.max(1, rendered.width * state.scale) + "px";
      patch.style.height = Math.max(1, rendered.height * state.scale) + "px";
      patch.style.backgroundImage = `url(${rendered.dataUrl})`;
      patch.style.backgroundRepeat = "no-repeat";
      patch.style.backgroundSize = "100% 100%";
    } catch (err) {
      // Safe fallback: if analysis cannot render yet, keep the patch invisible
      // rather than drawing a second, mismatched text representation over the
      // native PDF. The next render/export can retry.
      console.warn("Could not render committed text preview", err);
      patch.style.left = (original.x * state.scale) + "px";
      patch.style.top = (original.y * state.scale) + "px";
      patch.style.width = Math.max(1, original.w * state.scale) + "px";
      patch.style.height = Math.max(1, original.h * state.scale) + "px";
    }

    patch.addEventListener("click", (e) => {
      e.stopPropagation();
      beginExistingTextEdit(entry, edit, patch, overlay);
    });
    return patch;
  }

  async function renderExistingTextHits(entry, overlay) {
    const items = await discoverTextItems(entry);
    const edits = state.existingTextEdits[entry.id] || {};
    for (const item of items) {
      const edit = edits[item.id];
      if (edit) {
        const patch = await renderTextPatch(entry, edit, overlay);
        overlay.appendChild(patch);
      } else {
        overlay.appendChild(renderTextHit(entry, item, overlay));
      }
    }
  }

  let renderToken = 0; // guards against overlapping renderAll() calls (e.g. rapid undo/redo or tool switching)

  async function renderAll() {
    if (!state.scratchDoc) return;
    const myToken = ++renderToken;
    visiblePageCanvases.clear();
    state.pageAnalysisCanvases = {};
    state.pageAnalysisScales = {};
    pageScroll.innerHTML = "";
    for (const entry of state.plan) {
      if (myToken !== renderToken) return; // a newer render has already superseded this one
      const wrap = document.createElement("div");
      wrap.className = "page-wrap";
      const canvas = document.createElement("canvas");
      wrap.appendChild(canvas);
      const overlay = document.createElement("div");
      overlay.className = "page-overlay mode-" + state.toolMode;
      wrap.appendChild(overlay);
      pageScroll.appendChild(wrap);

      await renderPageCanvas(entry, canvas);
      visiblePageCanvases.set(entry.id, canvas);
      if (myToken !== renderToken) return;
      overlay.style.width = canvas.width + "px";
      overlay.style.height = canvas.height + "px";

      if (state.toolMode === "select") {
        await renderExistingTextHits(entry, overlay);
        if (myToken !== renderToken) return;
        await renderExistingImageHits(entry, overlay);
        if (myToken !== renderToken) return;
      }

      for (const annot of state.annotations[entry.id] || []) {
        overlay.appendChild(renderAnnotEl(entry, annot));
      }

      if (state.toolMode === "whiteout") {
        overlay.addEventListener("pointerdown", (e) => {
          if (e.target !== overlay) return;
          startWhiteoutDrag(e, entry, overlay);
        });
      }
      overlay.addEventListener("click", (e) => onOverlayClick(e, entry, overlay));
    }
    if (myToken !== renderToken) return;
    await renderThumbs();
    if (myToken !== renderToken) return;
    $("#zoom-level").textContent = Math.round((state.scale / 1.3) * 100) + "%";
  }

  async function renderThumbs() {
    thumbList.innerHTML = "";
    state.plan.forEach((entry, idx) => {
      const item = document.createElement("div");
      item.className = "thumb-item";
      item.draggable = true;
      item.dataset.id = entry.id;
      const canvas = document.createElement("canvas");
      item.appendChild(canvas);
      const bar = document.createElement("div");
      bar.className = "thumb-toolbar";
      bar.innerHTML = `
        <span class="thumb-index">${idx + 1}</span>
        <span>
          <button data-act="rotL" title="Rotate left">⟲</button>
          <button data-act="rotR" title="Rotate right">⟳</button>
          <button data-act="del" title="Delete page">🗑</button>
        </span>`;
      item.appendChild(bar);
      thumbList.appendChild(item);
      renderThumbCanvas(entry, canvas, 160);

      bar.querySelector('[data-act="del"]').addEventListener("click", () => {
        if (state.plan.length <= 1) { showToast("A PDF needs at least one page."); return; }
        pushHistory();
        state.plan = state.plan.filter((e) => e.id !== entry.id);
        renderAll();
      });
      bar.querySelector('[data-act="rotL"]').addEventListener("click", () => rotatePlanEntry(entry, "left"));
      bar.querySelector('[data-act="rotR"]').addEventListener("click", () => rotatePlanEntry(entry, "right"));

      item.addEventListener("dragstart", () => item.classList.add("dragging"));
      item.addEventListener("dragend", () => item.classList.remove("dragging"));
      item.addEventListener("dragover", (e) => e.preventDefault());
      item.addEventListener("drop", (e) => {
        e.preventDefault();
        const draggingEl = thumbList.querySelector(".dragging");
        if (!draggingEl || draggingEl === item) return;
        pushHistory();
        const fromId = draggingEl.dataset.id, toId = item.dataset.id;
        const fromIdx = state.plan.findIndex((e) => e.id === fromId);
        const toIdx = state.plan.findIndex((e) => e.id === toId);
        const [moved] = state.plan.splice(fromIdx, 1);
        state.plan.splice(toIdx, 0, moved);
        renderAll();
      });
    });
  }

  async function rotatePlanEntry(entry, dir) {
    pushHistory();
    const { width: oldW, height: oldH } = pageDispSize(entry);
    const page = state.scratchDoc.getPage(entry.pageIndex);
    const newIdx = await bakePage(page, dir === "right" ? 90 : 270);
    entry.pageIndex = newIdx;
    (state.annotations[entry.id] || []).forEach((a) => rotateAnnotBox(a, oldW, oldH, dir));
    // Rotating bakes the page into a brand-new page object, so any cached
    // "existing text" hit positions (keyed by this entry but computed for
    // the old page) are now stale and must be rediscovered from scratch —
    // otherwise clicking text after a rotate would open the editor in the
    // wrong spot all over again, the same bug this file already had.
    const hadPendingEdits = Object.keys(state.existingTextEdits[entry.id] || {}).length > 0;
    state.existingTextItems[entry.id] = [];
    state.existingTextEdits[entry.id] = {};
    const hadPendingImageEdits = Object.keys(state.existingImageEdits[entry.id] || {}).length > 0;
    state.existingImageItems[entry.id] = [];
    state.existingImageEdits[entry.id] = {};
    if (hadPendingEdits || hadPendingImageEdits) showToast("Rotating this page reset its in-place text/image edits — please redo them.");
    await refreshScratchPreview();
    renderAll();
  }

  /** Click-and-drag to draw a solid white rectangle over anything already
   *  on the page — the reliable way to remove an existing image (or any
   *  other original content) regardless of how it was embedded, since it
   *  doesn't depend on detecting the image at all. Reuses the same
   *  annotation model as text/image annotations, so drag/resize/delete on
   *  the finished box all work for free. */
  function startWhiteoutDrag(e, entry, overlay) {
    const rect = overlay.getBoundingClientRect();
    const startX = e.clientX - rect.left;
    const startY = e.clientY - rect.top;
    const preview = document.createElement("div");
    preview.className = "whiteout-preview";
    overlay.appendChild(preview);

    function update(ev) {
      const curX = ev.clientX - rect.left;
      const curY = ev.clientY - rect.top;
      const left = Math.min(startX, curX), top = Math.min(startY, curY);
      const w = Math.abs(curX - startX), h = Math.abs(curY - startY);
      preview.style.left = left + "px";
      preview.style.top = top + "px";
      preview.style.width = w + "px";
      preview.style.height = h + "px";
    }
    function finish(ev) {
      update(ev);
      const left = parseFloat(preview.style.left) || 0;
      const top = parseFloat(preview.style.top) || 0;
      const w = parseFloat(preview.style.width) || 0;
      const h = parseFloat(preview.style.height) || 0;
      preview.remove();
      window.removeEventListener("pointermove", update);
      window.removeEventListener("pointerup", finish);
      if (w < 5 || h < 5) return; // ignore accidental clicks
      pushHistory();
      const annot = {
        id: uid(), type: "whiteout",
        x: left / state.scale, y: top / state.scale,
        w: w / state.scale, h: h / state.scale, bgColor: "#ffffff",
      };
      state.annotations[entry.id].push(annot);
      sampleBackgroundColor(entry, annot.x, annot.y, annot.w, annot.h, 3).then((bgColor) => {
        annot.bgColor = bgColor;
        renderAll();
      });
      renderAll();
    }
    window.addEventListener("pointermove", update);
    window.addEventListener("pointerup", finish, { once: true });
  }

  function onOverlayClick(e, entry, overlay) {
    if (e.target !== overlay) return; // clicked an existing annotation, not empty space
    const rect = overlay.getBoundingClientRect();
    const px = (e.clientX - rect.left) / state.scale;
    const py = (e.clientY - rect.top) / state.scale;

    if (state.toolMode === "text") {
      pushHistory();
      const annot = { id: uid(), type: "text", x: px, y: py, w: 180, h: 24, text: "", fontSize: 16, color: "#20242a", fontKey: "helv" };
      state.annotations[entry.id].push(annot);
      renderAll().then(() => {
        const el = pageScroll.querySelector(`[data-id="${annot.id}"]`);
        if (el) { el.focus(); }
      });
      setToolMode("select");
    } else if (state.toolMode === "image") {
      state.pendingPlacePoint = { entryId: entry.id, x: px, y: py };
      $("#editor-image-input").click();
    } else if (state.toolMode === "signature") {
      state.pendingPlacePoint = { entryId: entry.id, x: px, y: py };
      SignaturePad.open().then((res) => { if (res) placeImageAnnot(res, state.pendingPlacePoint); setToolMode("select"); });
    }
  }

  function placeImageAnnot(res, point) {
    pushHistory();
    const targetW = 160;
    const targetH = targetW * (res.height / res.width);
    const annot = { id: uid(), type: "image", x: point.x - targetW / 2, y: point.y - targetH / 2, w: targetW, h: targetH, dataUrl: res.dataUrl };
    state.annotations[point.entryId].push(annot);
    renderAll();
  }

  $("#editor-image-input").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const dataUrl = await readFileAsDataURL(file);
    const img = await loadImageEl(dataUrl);
    if (state.pendingImageReplace) {
      const r = state.pendingImageReplace;
      state.pendingImageReplace = null;
      pushHistory();
      state.existingImageEdits[r.entryId][r.itemId] = {
        action: "replace", x: r.item.x, y: r.item.y, w: r.item.w, h: r.item.h,
        bgColor: r.bgColor || "#fff", replacementDataUrl: dataUrl, replacementWidth: img.naturalWidth, replacementHeight: img.naturalHeight
      };
      state.selectedExisting = null;
      contextPanel.hidden = true;
      renderAll();
      return;
    }
    if (!state.pendingPlacePoint) return;
    const point = state.pendingPlacePoint;
    state.pendingPlacePoint = null;
    placeImageAnnot({ dataUrl, width: img.naturalWidth, height: img.naturalHeight }, point);
    setToolMode("select");
  });

  function setToolMode(mode) {
    if (state.activeTextEdit) clearActiveTextEditor(true);
    state.selectedExisting = null;
    state.toolMode = mode;
    $$(".rail-btn[data-tool-mode]").forEach((b) => b.classList.toggle("active", b.dataset.toolMode === mode));
    $$(".page-overlay").forEach((o) => (o.className = "page-overlay mode-" + mode));
    // Hit targets for existing text/images (and the whiteout drag handler)
    // are only attached inside renderAll(), so switching tools has to
    // trigger a fresh render or those click targets silently go stale.
    renderAll();
  }

  $$(".rail-btn[data-tool-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.toolMode === "signature") {
        // Signature needs a placement click first, same as image — just arm the mode.
        setToolMode("signature");
      } else {
        setToolMode(btn.dataset.toolMode);
      }
    });
  });

  $("#btn-toggle-pages").addEventListener("click", () => $("#page-panel").classList.toggle("open"));
  $("#zoom-in").addEventListener("click", () => { state.scale = Math.min(3, state.scale * 1.15); renderAll(); });
  $("#zoom-out").addEventListener("click", () => { state.scale = Math.max(0.6, state.scale / 1.15); renderAll(); });

  $("#btn-undo").addEventListener("click", undo);
  $("#btn-redo").addEventListener("click", redo);
  document.addEventListener("keydown", (e) => {
    if (shell.hidden) return; // editor isn't open
    if ((e.key === "Delete" || e.key === "Backspace") && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
      const sel = state.selectedExisting;
      if (sel?.type === "image") {
        e.preventDefault();
        const hit = document.querySelector(`.pdf-image-hit.selected`);
        if (hit) hit.click();
        return;
      }
    }
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key !== "z" && key !== "y") return;
    e.preventDefault();
    // A still-open "edit existing text" box only commits on blur/Enter, so
    // an in-progress edit needs to be saved before jumping to an older
    // snapshot — otherwise Ctrl+Z would silently throw the typing away
    // without it ever having been undo-able on its own.
    if (document.activeElement?.classList?.contains("existing-text-editor")) clearActiveTextEditor(true);
    if (key === "y" || (key === "z" && e.shiftKey)) redo(); else undo();
  });

  $("#editor-merge-input").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      pushHistory();
      await withErrorToast(addSourceFile(file, { asNewDocument: false }), "edit:merge-in");
      renderAll();
      showToast(`Added "${file.name}"`);
    } catch (_) {}
  });

  /* ---------------- Word-wrapped text drawing for export ---------------- */
  function wrapText(text, font, size, maxWidth) {
    const lines = [];
    for (const paragraph of text.split("\n")) {
      let line = "";
      for (const word of paragraph.split(" ")) {
        const test = line ? line + " " + word : word;
        if (font.widthOfTextAtSize(test, size) > maxWidth && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      lines.push(line);
    }
    return lines;
  }

  /** Rasterizes handwriting-style text using the webfont already loaded on
   *  the page (same trick as the "type a signature" mode). This avoids
   *  fetching an external font file — and its uncertain availability —
   *  at export time; pdf-lib only ever sees a plain PNG. */
  function rasterizeHandText(text, fontSize, color) {
    const off = document.createElement("canvas");
    const pxSize = Math.max(40, fontSize * 4);
    off.width = 1600; off.height = pxSize * 1.6;
    const ctx = off.getContext("2d");
    ctx.font = pxSize + "px 'Caveat', cursive";
    ctx.fillStyle = color;
    ctx.textBaseline = "alphabetic";
    const metrics = ctx.measureText(text);
    off.width = Math.min(3000, Math.max(200, metrics.width + 40));
    // re-set font after resizing canvas (resizing clears context state)
    ctx.font = pxSize + "px 'Caveat', cursive";
    ctx.fillStyle = color;
    ctx.textBaseline = "alphabetic";
    ctx.fillText(text, 20, pxSize * 1.05);
    return { dataUrl: off.toDataURL("image/png"), pxSize, width: off.width, height: off.height };
  }

  function getTextLineCluster(entry, target) {
    const items = state.existingTextItems[entry.id] || [];
    const cy = target.y + target.h / 2;
    const yTol = Math.max(2, target.fontSize * 0.45);
    const candidates = items
      .filter((it) => Math.abs((it.y + it.h / 2) - cy) <= yTol)
      .filter((it) => Math.abs((it.fontSize || target.fontSize) - target.fontSize) <= Math.max(0.35, target.fontSize * 0.08))
      .filter((it) => {
        const a = String(it.fontKey || it.fontName || "").toLowerCase();
        const b = String(target.fontKey || target.fontName || "").toLowerCase();
        return !a || !b || a === b;
      })
      .sort((a, b) => a.x - b.x);

    if (!candidates.length) return [target];

    const idx = Math.max(0, candidates.findIndex((it) => it.id === target.id));
    // PDF.js can split one visible word/label into adjacent text items.
    // Only merge fragments that are genuinely touching; a full font-size gap
    // can incorrectly swallow the next independent field (e.g. an employer
    // name on the same line).
    const gapLimit = Math.max(2.5, target.fontSize * 0.28);
    let left = idx, right = idx;
    while (left > 0) {
      const a = candidates[left - 1], b = candidates[left];
      if (b.x - (a.x + a.w) > gapLimit) break;
      left--;
    }
    while (right < candidates.length - 1) {
      const a = candidates[right], b = candidates[right + 1];
      if (b.x - (a.x + a.w) > gapLimit) break;
      right++;
    }
    return candidates.slice(left, right + 1);
  }

  async function renderEditedTextRegion(entry, original, meta) {
    const source = await getPageAnalysisCanvas(entry);
    const scale = state.pageAnalysisScales[entry.id] || 4;
    const lineItems = getTextLineCluster(entry, original);
    const regionX = Math.max(0, Math.min(...lineItems.map((it) => it.x)) - 1.5);
    const regionY = Math.max(0, Math.min(...lineItems.map((it) => it.y)) - 1.5);
    const originalRight = Math.max(...lineItems.map((it) => it.x + it.w));
    const bounds = getInlineEditBounds(entry, original);
    const availableRight = Math.max(originalRight, bounds.right || (original.x + bounds.maxWidth));
    const regionBottom = Math.max(...lineItems.map((it) => it.y + it.h)) + 1.5;
    const regionH = Math.max(2, regionBottom - regionY);

    // Measure first, then size the localized raster region to the replacement
    // that is actually needed. The previous implementation always used the
    // original text width, so a longer valid replacement was clipped even when
    // there was plenty of blank space before the next PDF object.
    const text = String(meta.text || "");
    const { fontWeight, fontStyle, fontFamily } = fontCssFor(original);
    const baseSize = Math.max(4, Number(original.fontSize) || 12);
    const preMeasure = document.createElement("canvas").getContext("2d");
    preMeasure.font = `${fontStyle} ${fontWeight} ${baseSize * scale}px ${fontFamily}`;
    const desiredTextWidth = preMeasure.measureText(text || " " ).width / scale;
    const desiredRight = original.x + Math.max(originalRight - original.x, desiredTextWidth + 3);
    const regionRight = Math.min(Math.max(originalRight, desiredRight), availableRight) + 1.5;
    const regionW = Math.max(2, regionRight - regionX);

    const out = document.createElement("canvas");
    out.width = Math.max(1, Math.ceil(regionW * scale));
    out.height = Math.max(1, Math.ceil(regionH * scale));
    const ctx = out.getContext("2d");

    // Start with the untouched source pixels. This is what keeps neighboring
    // words, spacing, anti-aliasing and local background visually identical.
    ctx.drawImage(
      source,
      Math.floor(regionX * scale), Math.floor(regionY * scale),
      Math.ceil(regionW * scale), Math.ceil(regionH * scale),
      0, 0, out.width, out.height
    );

    const bg = meta.bgColor || "#ffffff";
    // Mask the complete logical PDF text run, not only the clicked fragment.
    // PDF.js frequently splits a visual label into several operators. Leaving
    // the unedited tail in the source image is what produced artifacts such as
    // "Project Managertor". The cluster has already been constrained by line,
    // font size/style and physical gap, so the mask remains local.
    const maskX = (regionX - regionX) * scale;
    const maskY = (regionY - regionY) * scale;
    const maskW = regionW * scale;
    const maskH = regionH * scale;
    ctx.fillStyle = bg;
    ctx.fillRect(maskX, maskY, maskW, maskH);

    if (!String(meta.text || "").trim()) {
      return { dataUrl: out.toDataURL("image/png"), width: regionW, height: regionH, x: regionX, y: regionY };
    }

    await ensureBrowserFontFace(original, meta.text);
    const measure = document.createElement("canvas").getContext("2d");
    measure.font = `${fontStyle} ${fontWeight} ${baseSize * scale}px ${fontFamily}`;
    let measured = measure.measureText(text || " " ).width;
    // Use the actual free space before the next same-line text object. Never
    // allow a replacement to paint over neighbouring source text.
    const availableWidth = Math.max(original.w, bounds.maxWidth);
    const maxWidth = Math.max(1, availableWidth * scale);
    let size = baseSize;
    let drawScaleX = 1;
    if (measured > maxWidth) {
      // Preserve the original cap height/weight first; only compress the
      // replacement horizontally when necessary. If compression would be
      // excessive, reduce point size as a second-stage safety valve.
      drawScaleX = Math.max(0.82, maxWidth / measured);
      if (drawScaleX <= 0.821) {
        size = Math.max(baseSize * 0.82, baseSize * (maxWidth / measured));
        measure.font = `${fontStyle} ${fontWeight} ${size * scale}px ${fontFamily}`;
        measured = measure.measureText(text || " ").width;
        drawScaleX = Math.min(1, maxWidth / Math.max(1, measured));
      }
    }

    // Preserve the source PDF baseline rather than guessing from ascent.
    const baselineTop = (original.baselineY - (regionY + 0)) * -1;
    const pageHeight = (await state.scratchPdfjsDoc.getPage(entry.pageIndex + 1)).view[3] || 0;
    const sourceBaselineFromTop = pageHeight - original.baselineY;
    const baselineInRegion = (sourceBaselineFromTop - regionY) * scale;

    ctx.font = `${fontStyle} ${fontWeight} ${size * scale}px ${fontFamily}`;
    ctx.fillStyle = meta.textColor || "#000000";
    ctx.textBaseline = "alphabetic";
    const drawX = (original.x - regionX) * scale;
    if (drawScaleX !== 1) {
      ctx.save();
      ctx.translate(drawX, baselineInRegion);
      ctx.scale(drawScaleX, 1);
      ctx.fillText(text, 0, 0);
      ctx.restore();
    } else {
      ctx.fillText(text, drawX, baselineInRegion);
    }

    return { dataUrl: out.toDataURL("image/png"), width: regionW, height: regionH, x: regionX, y: regionY };
  }

  async function buildOutputDoc() {
    const outDoc = await PDFDocument.create();
    outDoc.registerFontkit(fontkit);
    const fontCache = {};
    async function getBundledFontBytes(key) {
      if (bundledFontBytes[key]) return bundledFontBytes[key];
      const files = {
        carlito: "assets/fonts/Carlito-Regular.ttf",
        carlitoBold: "assets/fonts/Carlito-Bold.ttf",
        carlitoItalic: "assets/fonts/Carlito-Italic.ttf",
        carlitoBoldItalic: "assets/fonts/Carlito-BoldItalic.ttf",
      };
      const url = files[key];
      if (!url) return null;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Could not load ${url}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      bundledFontBytes[key] = bytes;
      return bytes;
    }
    async function getFont(key) {
      if (fontCache[key]) return fontCache[key];
      if (key === "helvBold") {
        fontCache[key] = await outDoc.embedFont(StandardFonts.HelveticaBold);
      } else if (key === "helvOblique") {
        fontCache[key] = await outDoc.embedFont(StandardFonts.HelveticaOblique);
      } else if (key === "helvBoldOblique") {
        fontCache[key] = await outDoc.embedFont(StandardFonts.HelveticaBoldOblique);
      } else if (key === "times") {
        fontCache[key] = await outDoc.embedFont(StandardFonts.TimesRoman);
      } else if (key === "courier") {
        fontCache[key] = await outDoc.embedFont(StandardFonts.Courier);
      } else if (/^carlito/.test(key)) {
        const bytes = await getBundledFontBytes(key);
        fontCache[key] = await outDoc.embedFont(bytes, { subset: true });
      } else {
        fontCache[key] = await outDoc.embedFont(StandardFonts.Helvetica);
      }
      return fontCache[key];
    }
    async function getOriginalFont(item) {
      // IMPORTANT: never embed pdf.js's raw `fontData` here. For subsetted/CID
      // fonts that byte stream can contain the source PDF's private glyph/CID
      // mapping. pdf-lib can embed the bytes, but new text drawn with them may
      // map characters to the wrong glyphs or render missing characters.
      // Instead, use a clean, full Unicode font with the same family/style.
      // Calibri-like resume text resolves to bundled Carlito above.
      return getFont(item.fontKey || "carlito");
    }
    const imgCache = {};
    async function getImage(dataUrl) {
      if (imgCache[dataUrl]) return imgCache[dataUrl];
      const isPng = dataUrl.startsWith("data:image/png");
      const base64 = dataUrl.split(",")[1];
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      imgCache[dataUrl] = isPng ? await outDoc.embedPng(bytes) : await outDoc.embedJpg(bytes);
      return imgCache[dataUrl];
    }

    for (const entry of state.plan) {
      const srcPage = state.scratchDoc.getPage(entry.pageIndex);
      const [copied] = await outDoc.copyPages(state.scratchDoc, [entry.pageIndex]);
      outDoc.addPage(copied);
      const { height: ph } = srcPage.getSize();

      // Replace only a localized text run, but rasterize the surrounding run
      // from the untouched source page into the same image. This prevents a
      // longer replacement (e.g. "Project Manager" replacing "Project") from
      // colliding with the neighboring original word. The source pixels keep
      // every untouched glyph visually identical; only the requested item is
      // masked and redrawn. The original page outside this tiny region remains
      // native/vector.
      const edits = state.existingTextEdits[entry.id] || {};
      const discoveredText = state.existingTextItems[entry.id] || [];
      const renderedEditRegions = [];
      for (const itemId of Object.keys(edits)) {
        const meta = edits[itemId];
        const original = discoveredText.find((x) => x.id === itemId) || discoveredText.find((x) =>
          x.text === (meta.originalText || meta.text) &&
          Math.abs(x.x - Number(meta.originalX ?? meta.x)) < 1.5 &&
          Math.abs(x.y - Number(meta.originalY ?? meta.y)) < 1.5
        ) || meta;
        const replacement = await renderEditedTextRegion(entry, original, meta);
        const embeddedText = await getImage(replacement.dataUrl);
        copied.drawImage(embeddedText, {
          x: replacement.x,
          y: ph - replacement.y - replacement.height,
          width: replacement.width,
          height: replacement.height,
        });
        renderedEditRegions.push({ x: replacement.x, y: replacement.y, w: replacement.width, h: replacement.height });
      }

      // Existing images/icons can be removed, their frame can be deleted,
      // or they can be replaced in-place. All destructive variants paint the
      // sampled background color instead of an unconditional white box.
      const imageEdits = state.existingImageEdits[entry.id] || {};
      const imageItems = state.existingImageItems[entry.id] || [];
      for (const key of Object.keys(imageEdits)) {
        const edit = imageEdits[key];
        const original = imageItems.find((x) => x.id === key) || edit;
        const region = imageActionRegion(original, edit);
        const bg = hexToRgb01(edit.bgColor || "#ffffff");
        copied.drawRectangle({ x: region.x, y: ph - region.y - region.h, width: region.w, height: region.h, color: rgb(bg.r, bg.g, bg.b) });
        if (edit.action === "replace" && edit.replacementDataUrl) {
          const replacement = await getImage(edit.replacementDataUrl);
          const rw = edit.replacementWidth || replacement.width;
          const rh = edit.replacementHeight || replacement.height;
          const scale = Math.min(region.w / rw, region.h / rh);
          const dw = rw * scale, dh = rh * scale;
          copied.drawImage(replacement, { x: region.x + (region.w - dw) / 2, y: ph - region.y - region.h + (region.h - dh) / 2, width: dw, height: dh });
        }
      }

      for (const annot of state.annotations[entry.id] || []) {
        if (annot.type === "whiteout") {
          const bg = hexToRgb01(annot.bgColor || "#ffffff");
          copied.drawRectangle({ x: annot.x, y: ph - annot.y - annot.h, width: annot.w, height: annot.h, color: rgb(bg.r, bg.g, bg.b) });
        } else if (annot.type === "image") {
          const embedded = await getImage(annot.dataUrl);
          copied.drawImage(embedded, { x: annot.x, y: ph - annot.y - annot.h, width: annot.w, height: annot.h });
        } else if (annot.type === "text" && annot.text.trim()) {
          if (annot.fontKey === "hand") {
            const raster = rasterizeHandText(annot.text, annot.fontSize, annot.color);
            const embedded = await getImage(raster.dataUrl);
            const drawH = annot.fontSize * 1.5;
            const drawW = drawH * (raster.width / raster.height);
            copied.drawImage(embedded, { x: annot.x, y: ph - annot.y - drawH, width: drawW, height: drawH });
          } else {
            const font = await getFont(annot.fontKey);
            const { r, g, b } = hexToRgb01(annot.color);
            const lines = wrapText(annot.text, font, annot.fontSize, annot.w);
            const lineHeight = annot.fontSize * 1.25;
            let cursorY = ph - annot.y - annot.fontSize;
            for (const line of lines) {
              copied.drawText(line, { x: annot.x, y: cursorY, size: annot.fontSize, font, color: rgb(r, g, b) });
              cursorY -= lineHeight;
            }
          }
        }
      }
    }
    return outDoc;
  }

  $("#btn-download-edit").addEventListener("click", async () => {
    clearActiveTextEditor(true); // belt-and-braces: commit any open edit even if blur didn't fire first (seen on some touch browsers)
    try {
      const outDoc = await buildOutputDoc();
      const bytes = await outDoc.save();
      downloadBytes(bytes, state.fileName.replace(/\.pdf$/i, "") + "-edited.pdf");
      announceDownload("edit");
    } catch (err) {
      console.error(err);
      showToast("Couldn't build the PDF — please try again.");
    }
  });

  wireDropzone(dropzone, $("#edit-file-input"), (files) => loadFirstFile(files[0]));
  ["dragover", "drop"].forEach((ev) => document.addEventListener(ev, (e) => { if (!shell.hidden || !dropzone.hidden) e.preventDefault(); }));

  return { loadFirstFile };
})();

/* ==================================================================== *
 *  MERGE TOOL
 * ==================================================================== */
const MergeTool = (() => {
  let files = []; // {id, file}
  const list = $("#merge-file-list");
  const dropzone = $("#merge-dropzone");
  const downloadBtn = $("#btn-merge-download");

  function render() {
    list.innerHTML = "";
    files.forEach((entry) => {
      const li = document.createElement("li");
      li.draggable = true;
      li.dataset.id = entry.id;
      li.innerHTML = `<span class="drag-handle">⠿</span><span class="file-name">${entry.file.name}</span><span class="file-meta">${formatBytes(entry.file.size)}</span><button class="remove-btn" aria-label="Remove">✕</button>`;
      li.querySelector(".remove-btn").addEventListener("click", () => { files = files.filter((f) => f.id !== entry.id); render(); });
      li.addEventListener("dragstart", () => li.classList.add("dragging"));
      li.addEventListener("dragend", () => li.classList.remove("dragging"));
      li.addEventListener("dragover", (e) => e.preventDefault());
      li.addEventListener("drop", (e) => {
        e.preventDefault();
        const draggingEl = list.querySelector(".dragging");
        if (!draggingEl || draggingEl === li) return;
        const fromIdx = files.findIndex((f) => f.id === draggingEl.dataset.id);
        const toIdx = files.findIndex((f) => f.id === li.dataset.id);
        const [moved] = files.splice(fromIdx, 1);
        files.splice(toIdx, 0, moved);
        render();
      });
      list.appendChild(li);
    });
    downloadBtn.disabled = files.length < 2;
  }

  function addFiles(newFiles) {
    newFiles.forEach((file) => files.push({ id: uid(), file }));
    render();
  }

  downloadBtn.addEventListener("click", async () => {
    try {
      const outDoc = await PDFDocument.create();
      for (const entry of files) {
        const buf = await readFileAsArrayBuffer(entry.file);
        const srcDoc = await PDFDocument.load(new Uint8Array(buf), { ignoreEncryption: true });
        const pages = await outDoc.copyPages(srcDoc, srcDoc.getPageIndices());
        pages.forEach((p) => outDoc.addPage(p));
      }
      const bytes = await outDoc.save();
      downloadBytes(bytes, "merged.pdf");
      announceDownload("merge");
    } catch (err) {
      console.error(err);
      showToast("Couldn't merge those files — is one of them password protected?");
    }
  });

  wireDropzone(dropzone, $("#merge-file-input"), addFiles);
  return {};
})();

/* ==================================================================== *
 *  SPLIT / EXTRACT TOOL
 * ==================================================================== */
const SplitTool = (() => {
  let srcDoc = null, pdfjsDoc = null, fileName = "document.pdf";
  let selected = new Set();
  const dropzone = $("#split-dropzone");
  const workspace = $("#split-workspace");
  const grid = $("#split-thumb-grid");

  async function load(file) {
    try {
      const buf = await readFileAsArrayBuffer(file);
      const bytes = new Uint8Array(buf);
      srcDoc = await withErrorToast(PDFDocument.load(bytes, { ignoreEncryption: true }), "split:load");
      pdfjsDoc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      fileName = file.name;
      selected = new Set(srcDoc.getPageIndices());
      dropzone.hidden = true;
      workspace.hidden = false;
      await renderGrid();
    } catch (_) {}
  }

  async function renderGrid() {
    grid.innerHTML = "";
    const n = srcDoc.getPageCount();
    for (let i = 0; i < n; i++) {
      const card = document.createElement("div");
      card.className = "thumb-card" + (selected.has(i) ? " selected" : "");
      card.innerHTML = `<div class="thumb-check">✓</div><canvas></canvas><div class="thumb-label">Page ${i + 1}</div>`;
      grid.appendChild(card);
      card.addEventListener("click", () => {
        if (selected.has(i)) selected.delete(i); else selected.add(i);
        card.classList.toggle("selected");
      });
      const page = await pdfjsDoc.getPage(i + 1);
      const base = page.getViewport({ scale: 1 });
      const scale = 220 / base.width;
      const viewport = page.getViewport({ scale });
      const canvas = card.querySelector("canvas");
      canvas.width = viewport.width; canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    }
  }

  $("#split-select-all").addEventListener("click", () => { selected = new Set(srcDoc.getPageIndices()); renderGrid(); });
  $("#split-select-none").addEventListener("click", () => { selected = new Set(); renderGrid(); });

  $("#btn-split-extract").addEventListener("click", async () => {
    if (!selected.size) { showToast("Select at least one page first."); return; }
    try {
      const outDoc = await PDFDocument.create();
      const idxs = Array.from(selected).sort((a, b) => a - b);
      const pages = await outDoc.copyPages(srcDoc, idxs);
      pages.forEach((p) => outDoc.addPage(p));
      const bytes = await outDoc.save();
      downloadBytes(bytes, fileName.replace(/\.pdf$/i, "") + "-selected.pdf");
      announceDownload("split");
    } catch (err) { console.error(err); showToast("Couldn't extract those pages."); }
  });

  $("#btn-split-each").addEventListener("click", async () => {
    if (!selected.size) { showToast("Select at least one page first."); return; }
    const idxs = Array.from(selected).sort((a, b) => a - b);
    for (let i = 0; i < idxs.length; i++) {
      const outDoc = await PDFDocument.create();
      const [p] = await outDoc.copyPages(srcDoc, [idxs[i]]);
      outDoc.addPage(p);
      const bytes = await outDoc.save();
      downloadBytes(bytes, fileName.replace(/\.pdf$/i, "") + `-page-${idxs[i] + 1}.pdf`);
      await new Promise((r) => setTimeout(r, 350)); // avoid the browser blocking rapid downloads
    }
    announceDownload("split");
  });

  wireDropzone(dropzone, $("#split-file-input"), (files) => load(files[0]));
  return {};
})();

/* ==================================================================== *
 *  FILL FORM TOOL
 * ==================================================================== */
const FillTool = (() => {
  let srcDoc = null, pdfjsDoc = null, fileName = "document.pdf", form = null;
  const dropzone = $("#fill-dropzone");
  const workspace = $("#fill-workspace");
  const emptyState = $("#fill-empty-state");
  const fieldsList = $("#fill-fields-list");
  const pageScrollEl = $("#fill-page-scroll");

  async function load(file) {
    try {
      const buf = await readFileAsArrayBuffer(file);
      const bytes = new Uint8Array(buf);
      srcDoc = await withErrorToast(PDFDocument.load(bytes, { ignoreEncryption: true }), "fill:load");
      pdfjsDoc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      fileName = file.name;
      form = srcDoc.getForm();
      const fields = form.getFields();
      dropzone.hidden = true;

      if (!fields.length) {
        emptyState.hidden = false;
        workspace.hidden = true;
        return;
      }
      emptyState.hidden = true;
      workspace.hidden = false;
      renderFieldInputs(fields);
      await renderPreviewPages();
    } catch (_) {}
  }

  function renderFieldInputs(fields) {
    fieldsList.innerHTML = "";
    fields.forEach((field) => {
      const row = document.createElement("div");
      const name = field.getName();
      const type = field.constructor.name;
      if (type === "PDFCheckBox") {
        row.className = "field-row checkbox-field";
        row.innerHTML = `<input type="checkbox" id="f_${uid()}" /> <label>${name}</label>`;
        const input = row.querySelector("input");
        input.checked = field.isChecked();
        input.addEventListener("change", () => (input.checked ? field.check() : field.uncheck()));
      } else if (type === "PDFDropdown" || type === "PDFOptionList") {
        row.className = "field-row";
        const options = field.getOptions();
        row.innerHTML = `<label>${name}</label><select>${options.map((o) => `<option value="${o}">${o}</option>`).join("")}</select>`;
        const select = row.querySelector("select");
        const cur = field.getSelected();
        if (cur && cur[0]) select.value = cur[0];
        select.addEventListener("change", () => field.select(select.value));
      } else if (type === "PDFRadioGroup") {
        row.className = "field-row";
        const options = field.getOptions();
        row.innerHTML = `<label>${name}</label><select><option value="">—</option>${options.map((o) => `<option value="${o}">${o}</option>`).join("")}</select>`;
        const select = row.querySelector("select");
        const cur = field.getSelected();
        if (cur) select.value = cur;
        select.addEventListener("change", () => field.select(select.value));
      } else {
        row.className = "field-row";
        row.innerHTML = `<label>${name}</label><input type="text" />`;
        const input = row.querySelector("input");
        try { input.value = field.getText() || ""; } catch (_) {}
        input.addEventListener("input", () => { try { field.setText(input.value); } catch (_) {} });
      }
      fieldsList.appendChild(row);
    });
  }

  async function renderPreviewPages() {
    pageScrollEl.innerHTML = "";
    const n = pdfjsDoc.numPages;
    for (let i = 1; i <= n; i++) {
      const page = await pdfjsDoc.getPage(i);
      const viewport = page.getViewport({ scale: 1.1 });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width; canvas.height = viewport.height;
      const wrap = document.createElement("div");
      wrap.className = "page-wrap";
      wrap.appendChild(canvas);
      pageScrollEl.appendChild(wrap);
      await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    }
  }

  $("#btn-fill-download").addEventListener("click", async () => {
    try {
      if ($("#fill-flatten").checked) form.flatten();
      const bytes = await srcDoc.save();
      downloadBytes(bytes, fileName.replace(/\.pdf$/i, "") + "-filled.pdf");
      announceDownload("fill");
    } catch (err) { console.error(err); showToast("Couldn't save the filled form."); }
  });

  wireDropzone(dropzone, $("#fill-file-input"), (files) => load(files[0]));
  return {};
})();

/* ==================================================================== *
 *  COMPRESS TOOL
 * ==================================================================== */
const CompressTool = (() => {
  let sourceBytes = null;
  let pdfjsDoc = null;
  let fileName = "document.pdf";
  let originalSize = 0;
  let resultBytes = null;
  let resultMode = "native";

  const dropzone = $("#compress-dropzone");
  const workspace = $("#compress-workspace");
  const resultBox = $("#compress-result");
  const resultNote = $("#compress-note");

  // Important product invariant:
  // Native-text/vector PDFs are NEVER rasterized by this tool.
  // Only pages that are genuinely image-only/scanned are eligible for
  // lossy JPEG compression. This keeps the Edit tool's quality-preservation
  // guarantees intact and prevents Compress from destroying selectable text.
  const QUALITY = {
    high: { dpi: 180, q: 0.88 },
    medium: { dpi: 130, q: 0.72 },
    low: { dpi: 90, q: 0.52 }
  };

  async function inspectPdf() {
    const pageInfo = [];
    let textPageCount = 0;

    for (let i = 1; i <= pdfjsDoc.numPages; i++) {
      const page = await pdfjsDoc.getPage(i);
      const text = await page.getTextContent({
        normalizeWhitespace: false,
        disableCombineTextItems: true
      });
      const hasText = text.items.some((item) => typeof item.str === "string" && item.str.trim().length > 0);
      pageInfo.push({ page, hasText });
      if (hasText) textPageCount++;
    }

    return { pageInfo, textPageCount, scanOnly: textPageCount === 0 };
  }

  async function load(file) {
    try {
      const buf = await readFileAsArrayBuffer(file);
      sourceBytes = new Uint8Array(buf);
      pdfjsDoc = await withErrorToast(pdfjsLib.getDocument({ data: sourceBytes.slice() }).promise, "compress:load");
      fileName = file.name;
      originalSize = file.size;
      resultBytes = null;
      resultMode = "native";
      dropzone.hidden = true;
      workspace.hidden = false;
      resultBox.hidden = true;
      resultNote.textContent = "Inspecting the PDF…";
      const info = await inspectPdf();
      resultMode = info.scanOnly ? "scan" : "native";
      resultNote.textContent = info.scanOnly
        ? "Scanned/image-only PDF detected. Compression can reduce image quality depending on the level you choose."
        : "Native text/vector content detected. We will preserve it and optimize the PDF structure instead of rasterizing the pages.";
    } catch (_) {}
  }

  function selectedQuality() {
    const val = $$('input[name="cq"]').find((r) => r.checked).value;
    return QUALITY[val];
  }

  async function compressNativePdf() {
    // pdf-lib rewrites the document structure without rendering pages to images.
    // Keep native text, vector paths, annotations and embedded resources intact.
    const doc = await PDFDocument.load(sourceBytes.slice(), {
      ignoreEncryption: true,
      updateMetadata: false
    });
    return new Uint8Array(await doc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      updateFieldAppearances: false,
      objectsPerTick: 50
    }));
  }

  async function compressScannedPdf() {
    const { dpi, q } = selectedQuality();
    const outDoc = await PDFDocument.create();
    const n = pdfjsDoc.numPages;

    for (let i = 1; i <= n; i++) {
      const page = await pdfjsDoc.getPage(i);
      const ptViewport = page.getViewport({ scale: 1 });
      const scale = dpi / 72;
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d", { alpha: false });
      await page.render({ canvasContext: ctx, viewport, background: "#ffffff" }).promise;
      const jpegDataUrl = canvas.toDataURL("image/jpeg", q);
      const jpegBytes = Uint8Array.from(atob(jpegDataUrl.split(",")[1]), (c) => c.charCodeAt(0));
      const embedded = await outDoc.embedJpg(jpegBytes);
      const newPage = outDoc.addPage([ptViewport.width, ptViewport.height]);
      newPage.drawImage(embedded, { x: 0, y: 0, width: ptViewport.width, height: ptViewport.height });
      canvas.width = 1;
      canvas.height = 1;
    }

    return new Uint8Array(await outDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      updateFieldAppearances: false
    }));
  }

  $("#btn-compress-run").addEventListener("click", async () => {
    const btn = $("#btn-compress-run");
    btn.disabled = true;
    btn.textContent = "Optimizing…";
    resultBox.hidden = true;

    try {
      let candidate;

      if (resultMode === "scan") {
        candidate = await compressScannedPdf();
      } else {
        candidate = await compressNativePdf();
      }

      // Never replace a file with a larger result just to claim compression.
      // Returning the original bytes is the safest outcome when the source is
      // already more compact than pdf-lib's normalized representation.
      if (candidate.byteLength < sourceBytes.byteLength) {
        resultBytes = candidate;
        resultNote.textContent = resultMode === "scan"
          ? "Compressed as an image-only PDF. Text was not present in the source, so raster compression was used."
          : "Optimized without rasterizing native text/vector content.";
      } else {
        resultBytes = sourceBytes.slice();
        resultNote.textContent = "This PDF is already efficiently encoded. No safe size reduction was found, so the original bytes are preserved rather than reducing quality.";
      }

      $("#compress-before").textContent = formatBytes(originalSize);
      $("#compress-after").textContent = formatBytes(resultBytes.byteLength);
      resultBox.hidden = false;
    } catch (err) {
      console.error(err);
      showToast("Couldn't compress that PDF.");
    } finally {
      btn.disabled = false;
      btn.textContent = "Compress";
    }
  });

  $("#btn-compress-download").addEventListener("click", () => {
    if (!resultBytes) return;
    downloadBytes(resultBytes, fileName.replace(/\.pdf$/i, "") + "-compressed.pdf");
    announceDownload("compress");
  });

  wireDropzone(dropzone, $("#compress-file-input"), (files) => load(files[0]));
  return {};
})();

/* ------------------------------------------------------------------ *
 * Boot
 * ------------------------------------------------------------------ */
renderRoute();
