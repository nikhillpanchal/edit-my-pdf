/* ==========================================================================
   Edit my PDF — app.js
   Everything runs client-side. pdf.js renders pages for preview;
   pdf-lib builds the final PDF bytes for download. No server involved.
   ========================================================================== */
"use strict";

const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;

/* ------------------------------------------------------------------ *
 * Font Catalog (Top Free Commercial Alternatives to Paid Fonts)
 * ------------------------------------------------------------------ */
const FONT_REGISTRY = {
  // Standard PDF 14 Built-ins
  helv: { label: "Helvetica / Arial (Standard Sans)", family: "Helvetica, Arial, sans-serif", standard: StandardFonts.Helvetica, category: "sans" },
  helvBold: { label: "Helvetica / Arial Bold", family: "Helvetica, Arial, sans-serif", weight: "700", standard: StandardFonts.HelveticaBold, category: "sans" },
  times: { label: "Times Roman (Standard Serif)", family: "'Times New Roman', Times, serif", standard: StandardFonts.TimesRoman, category: "serif" },
  courier: { label: "Courier (Standard Mono)", family: "'Courier New', Courier, monospace", standard: StandardFonts.Courier, category: "mono" },
  hand: { label: "Caveat (Handwriting / Signature)", family: "'Caveat', cursive", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/caveat/Caveat%5Bwght%5D.ttf", category: "hand" },

  // Swiss & Neo-Grotesque (Helvetica / Arial / Univers / Söhne alternatives)
  inter: { label: "Inter (Helvetica / Neue Haas alternative)", family: "'Inter', Arial, sans-serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/inter/Inter%5Bopsz%2Cwght%5D.ttf", category: "sans" },
  roboto: { label: "Roboto (Univers / Neo-Grotesque)", family: "'Roboto', Arial, sans-serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/roboto/Roboto%5Bwdth%2Cwght%5D.ttf", category: "sans" },
  arimo: { label: "Arimo (Arial / Calibri metric match)", family: "'Arimo', Arial, sans-serif", url: "https://raw.githubusercontent.com/google/fonts/main/apache/arimo/Arimo%5Bwght%5D.ttf", category: "sans" },
  worksans: { label: "Work Sans (Akzidenz-Grotesk alternative)", family: "'Work Sans', Arial, sans-serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/worksans/WorkSans%5Bwght%5D.ttf", category: "sans" },

  // Geometric Sans (Futura / Gotham / Proxima Nova / Avenir alternatives)
  montserrat: { label: "Montserrat (Gotham / Proxima alternative)", family: "'Montserrat', sans-serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/montserrat/Montserrat%5Bwght%5D.ttf", category: "sans" },
  jost: { label: "Jost (Futura / Century Gothic alternative)", family: "'Jost', sans-serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/jost/Jost%5Bital%2Cwght%5D.ttf", category: "sans" },
  dmsans: { label: "DM Sans (Circular / Avenir alternative)", family: "'DM Sans', sans-serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/dmsans/DMSans%5Bopsz%2Cwght%5D.ttf", category: "sans" },
  plusjakarta: { label: "Plus Jakarta Sans (Modern Tech Sans)", family: "'Plus Jakarta Sans', sans-serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/plusjakartasans/PlusJakartaSans%5Bwght%5D.ttf", category: "sans" },

  // Humanist Sans (Gill Sans / Frutiger / Myriad / Open Sans alternatives)
  lato: { label: "Lato (Gill Sans / Humanist alternative)", family: "'Lato', sans-serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/lato/Lato-Regular.ttf", category: "sans" },
  firasans: { label: "Fira Sans (FF Meta / Myriad alternative)", family: "'Fira Sans', sans-serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/firasans/FiraSans-Regular.ttf", category: "sans" },

  // Classic Serifs (Times New Roman / Garamond / Baskerville / Georgia alternatives)
  tinos: { label: "Tinos (Times New Roman metric match)", family: "'Tinos', 'Times New Roman', serif", url: "https://raw.githubusercontent.com/google/fonts/main/apache/tinos/Tinos-Regular.ttf", category: "serif" },
  ebgaramond: { label: "EB Garamond (Adobe Garamond / Sabon)", family: "'EB Garamond', serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/ebgaramond/EBGaramond%5Bwght%5D.ttf", category: "serif" },
  cormorant: { label: "Cormorant Garamond (Editorial Garamond)", family: "'Cormorant Garamond', serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/cormorantgaramond/CormorantGaramond-Regular.ttf", category: "serif" },
  librebaskerville: { label: "Libre Baskerville (Baskerville / Book)", family: "'Libre Baskerville', serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/librebaskerville/LibreBaskerville-Regular.ttf", category: "serif" },
  caslon: { label: "Libre Caslon (Adobe Caslon alternative)", family: "'Libre Caslon Text', serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/librecaslontext/LibreCaslonText-Regular.ttf", category: "serif" },
  lora: { label: "Lora (Georgia / Cambria alternative)", family: "'Lora', Georgia, serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/lora/Lora%5Bwght%5D.ttf", category: "serif" },
  crimson: { label: "Crimson Pro (Minion Pro / Palatino)", family: "'Crimson Pro', serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/crimsonpro/CrimsonPro%5Bwght%5D.ttf", category: "serif" },

  // High-Contrast Display & Slab Serifs (Didot / Bodoni / Clarendon alternatives)
  playfair: { label: "Playfair Display (Didot / Modern Serif)", family: "'Playfair Display', serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/playfairdisplay/PlayfairDisplay%5Bwght%5D.ttf", category: "serif" },
  bodoni: { label: "Bodoni Moda (Bodoni Luxury Serif)", family: "'Bodoni Moda', serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/bodonimoda/BodoniModa%5Bopsz%2Cwght%5D.ttf", category: "serif" },
  fraunces: { label: "Fraunces (Editorial New / Cooper)", family: "'Fraunces', serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/fraunces/Fraunces%5Bopsz%2Cwght%5D.ttf", category: "serif" },
  besley: { label: "Besley (Clarendon / Century Slab)", family: "'Besley', serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/besley/Besley%5Bital%2Cwght%5D.ttf", category: "serif" },
  arvo: { label: "Arvo (Rockwell / Geometric Slab)", family: "'Arvo', serif", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/arvo/Arvo-Regular.ttf", category: "serif" },

  // Monospace & Developer Fonts (Courier / SF Mono / Consolas alternatives)
  cousine: { label: "Cousine (Courier New metric match)", family: "'Cousine', 'Courier New', monospace", url: "https://raw.githubusercontent.com/google/fonts/main/apache/cousine/Cousine-Regular.ttf", category: "mono" },
  firacode: { label: "Fira Code (Consolas / Operator Mono)", family: "'Fira Code', monospace", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/firacode/FiraCode%5Bwght%5D.ttf", category: "mono" },
  ibmplexmono: { label: "IBM Plex Mono (Technical / SF Mono)", family: "'IBM Plex Mono', monospace", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexmono/IBMPlexMono-Regular.ttf", category: "mono" },
  spacemono: { label: "Space Mono (Apercu Mono / Display)", family: "'Space Mono', monospace", url: "https://raw.githubusercontent.com/google/fonts/main/ofl/spacemono/SpaceMono-Regular.ttf", category: "mono" }
};

/* ------------------------------------------------------------------ *
 * Small shared utilities
 * ------------------------------------------------------------------ */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
  if (!el) return;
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

function announceDownload(toolName) {
  showToast("Downloaded! Created with ❤️ by a Tech Recruiter.");
  if (typeof window.trackDownload === "function") window.trackDownload(toolName);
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

async function renderPdfPageHiDPI(pdfjsPage, canvas, cssScale, extraRenderOpts = {}) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const cssViewport = pdfjsPage.getViewport({ scale: cssScale });
  const hiViewport = pdfjsPage.getViewport({ scale: cssScale * dpr });
  canvas.width = Math.max(1, Math.floor(hiViewport.width));
  canvas.height = Math.max(1, Math.floor(hiViewport.height));
  canvas.style.width = Math.floor(cssViewport.width) + "px";
  canvas.style.height = Math.floor(cssViewport.height) + "px";
  const ctx = canvas.getContext("2d", extraRenderOpts.contextAlpha === false ? { alpha: false } : undefined);
  await pdfjsPage.render({
    canvasContext: ctx,
    viewport: hiViewport,
    ...(extraRenderOpts.background ? { background: extraRenderOpts.background } : {}),
  }).promise;
  return cssViewport;
}

async function safeDestroyPdfjsDoc(doc) {
  if (doc && typeof doc.destroy === "function") {
    try { await doc.destroy(); } catch (_) {}
  }
}

function wireDropzone(zoneEl, inputEl, onFiles) {
  if (!zoneEl || !inputEl) return;
  zoneEl.addEventListener("dragover", (e) => { e.preventDefault(); zoneEl.classList.add("drag-over"); });
  zoneEl.addEventListener("dragleave", () => zoneEl.classList.remove("drag-over"));
  zoneEl.addEventListener("drop", (e) => {
    e.preventDefault();
    zoneEl.classList.remove("drag-over");
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    if (files.length) onFiles(files);
    else showToast("Please drop a valid PDF file.");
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
 * Theme toggle
 * ------------------------------------------------------------------ */
(function initTheme() {
  try {
    const saved = localStorage.getItem("emp_theme");
    if (saved === "dark" || saved === "light") {
      document.documentElement.setAttribute("data-theme", saved);
    }
  } catch (_) {}
  const btn = $("#btn-theme-toggle");
  if (btn) {
    btn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const isDark = cur ? cur === "dark" : prefersDark;
      const next = isDark ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("emp_theme", next); } catch (_) {}
    });
  }
})();

/* ------------------------------------------------------------------ *
 * Router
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
    if (typeof window.trackToolOpen === "function") window.trackToolOpen(tool);
  }
  $$(".topnav a").forEach((a) => a.classList.toggle("active", a.dataset.tool === tool));
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", renderRoute);

/* ==================================================================== *
 *  SIGNATURE MODAL
 * ==================================================================== */
const SignaturePad = (() => {
  const modal = $("#sig-modal");
  const canvas = $("#sig-draw-canvas");
  const ctx = canvas.getContext("2d");
  const inkColorInput = $("#sig-ink-color");
  let drawing = false, lastPt = null, hasDrawn = false;
  let resolveFn = null;

  function settle(val) {
    if (resolveFn) {
      const fn = resolveFn;
      resolveFn = null;
      fn(val);
    }
  }

  function applyStrokeStyle() {
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = inkColorInput ? inkColorInput.value : "#1c2530";
  }

  function resizeCanvasForDPR() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    applyStrokeStyle();
  }

  function clearDraw() {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    hasDrawn = false;
  }

  if (inkColorInput) {
    inkColorInput.addEventListener("input", () => {
      applyStrokeStyle();
      const preview = $("#sig-type-preview");
      if (preview) preview.style.color = inkColorInput.value;
    });
  }

  function ptFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return { x: t.clientX - rect.left, y: t.clientY - rect.top };
  }

  canvas.addEventListener("pointerdown", (e) => {
    drawing = true; hasDrawn = true;
    applyStrokeStyle();
    lastPt = ptFromEvent(e);
    ctx.beginPath();
    ctx.arc(lastPt.x, lastPt.y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();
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

  $$(".sig-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      $$(".sig-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      $$(".sig-panel").forEach((p) => (p.hidden = p.dataset.sigPanel !== tab.dataset.sigTab));
    });
  });

  const typeInput = $("#sig-type-input");
  const typePreview = $("#sig-type-preview");
  typeInput.addEventListener("input", () => { typePreview.textContent = typeInput.value; });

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

  function cropSignatureCanvas(srcCanvas, pad = 12) {
    const w = srcCanvas.width, h = srcCanvas.height;
    const sctx = srcCanvas.getContext("2d");
    const data = sctx.getImageData(0, 0, w, h).data;
    let minX = w, minY = h, maxX = 0, maxY = 0, found = false;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const a = data[(y * w + x) * 4 + 3];
        if (a > 15) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          found = true;
        }
      }
    }
    if (!found) return null;
    const x0 = Math.max(0, minX - pad);
    const y0 = Math.max(0, minY - pad);
    const cropW = Math.min(w - x0, (maxX - minX + 1) + pad * 2);
    const cropH = Math.min(h - y0, (maxY - minY + 1) + pad * 2);
    const out = document.createElement("canvas");
    out.width = cropW;
    out.height = cropH;
    out.getContext("2d").drawImage(srcCanvas, x0, y0, cropW, cropH, 0, 0, cropW, cropH);
    return { dataUrl: out.toDataURL("image/png"), width: cropW, height: cropH };
  }

  async function buildResult() {
    const tab = activeTab();
    if (tab === "draw") {
      if (!hasDrawn) return null;
      return cropSignatureCanvas(canvas, 14) || {
        dataUrl: canvas.toDataURL("image/png"),
        width: canvas.width,
        height: canvas.height,
      };
    }
    if (tab === "type") {
      const name = typeInput.value.trim();
      if (!name) return null;
      const off = document.createElement("canvas");
      off.width = 1100; off.height = 300;
      const octx = off.getContext("2d");
      octx.clearRect(0, 0, off.width, off.height);
      octx.font = "140px 'Caveat', cursive";
      octx.fillStyle = inkColorInput ? inkColorInput.value : "#1c2530";
      octx.textBaseline = "middle";
      const w = octx.measureText(name).width;
      octx.fillText(name, Math.max(20, (off.width - w) / 2), off.height / 2 + 8);
      return cropSignatureCanvas(off, 16) || { dataUrl: off.toDataURL("image/png"), width: off.width, height: off.height };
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
    settle(result);
  });
  $("#sig-cancel").addEventListener("click", () => { modal.close(); settle(null); });
  $("#sig-close").addEventListener("click", () => { modal.close(); settle(null); });
  modal.addEventListener("close", () => settle(null));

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
 *  EDIT TOOL
 * ==================================================================== */
const EditTool = (() => {
  const state = {
    scratchDoc: null,
    scratchPdfjsDoc: null,
    fileName: "document.pdf",
    plan: [],
    annotations: {},
    scale: 1.3,
    toolMode: "select",
    selectedAnnotId: null,
    pendingPlacePoint: null,
    pendingImageReplace: null,
    existingTextItems: {},
    existingTextEdits: {},
    activeTextEdit: null,
    selectedExisting: null,
    existingImageItems: {},
    existingImageEdits: {},
    pageAnalysisCanvases: {},
    pageAnalysisScales: {},
    pageFontRecommendations: {}, // entryId -> [{ fontKey, count, avgSize }]
    history: { undo: [], redo: [] },
  };

  const fontBytesCache = new Map();
  const browserFontFaceCache = new Map();
  const visiblePageCanvases = new Map();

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
    state.existingTextItems = {};
    state.existingImageItems = {};
    state.selectedExisting = null;
    state.selectedAnnotId = null;
  }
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
    contextPanel.hidden = true;
    updateUndoRedoButtons();
    renderAll();
  }
  function redo() {
    if (!state.history.redo.length) return;
    clearActiveTextEditor(false);
    state.history.undo.push(snapshotState());
    applySnapshot(state.history.redo.pop());
    contextPanel.hidden = true;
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

  function rotateAnnotBox(a, oldW, oldH, dir) {
    let nx, ny, nw, nh;
    if (dir === "right") {
      nx = oldH - a.y - a.h; ny = a.x; nw = a.h; nh = a.w;
    } else {
      nx = a.y; ny = oldW - a.x - a.w; nw = a.h; nh = a.w;
    }
    a.x = nx; a.y = ny; a.w = nw; a.h = nh;
  }

  async function refreshScratchPreview() {
    const bytes = await state.scratchDoc.save();
    const prevDoc = state.scratchPdfjsDoc;
    state.scratchPdfjsDoc = await pdfjsLib.getDocument({ data: bytes }).promise;
    await safeDestroyPdfjsDoc(prevDoc);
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
      state.selectedAnnotId = null;
      state.selectedExisting = null;
      state.existingImageItems = {};
      state.existingImageEdits = {};
      state.pageAnalysisCanvases = {};
      state.pageAnalysisScales = {};
      state.pageFontRecommendations = {};
      state.history = { undo: [], redo: [] };
      state.fileName = file.name;
    }
    const srcPages = srcDoc.getPages();
    for (const p of srcPages) {
      const angle = p.getRotation().angle || 0;
      const idx = await bakePage(p, angle);
      const entryId = uid();
      state.plan.push({ id: entryId, pageIndex: idx });
      state.annotations[entryId] = [];
      state.existingTextItems[entryId] = [];
      state.existingTextEdits[entryId] = {};
      state.existingImageItems[entryId] = [];
      state.existingImageEdits[entryId] = {};
      state.pageAnalysisCanvases[entryId] = null;
      state.pageAnalysisScales[entryId] = 4;
      state.pageFontRecommendations[entryId] = [];
    }
    await refreshScratchPreview();
  }

  async function loadFirstFile(file) {
    try {
      await withErrorToast(addSourceFile(file, { asNewDocument: true }), "edit:load");
      dropzone.hidden = true;
      dropzone.style.display = "none";
      shell.hidden = false;
      contextPanel.hidden = true;
      $("#editor-filename").textContent = state.fileName;
      updateUndoRedoButtons();
      renderAll();
    } catch (_) {}
  }

  const newFileBtn = $("#btn-edit-new-file");
  if (newFileBtn) {
    newFileBtn.addEventListener("click", () => {
      $("#edit-file-input").click();
    });
  }

  function pageDispSize(entry) {
    const page = state.scratchDoc.getPage(entry.pageIndex);
    return page.getSize();
  }

  async function renderPageCanvas(entry, canvas) {
    const pdfjsPage = await state.scratchPdfjsDoc.getPage(entry.pageIndex + 1);
    return renderPdfPageHiDPI(pdfjsPage, canvas, state.scale);
  }

  async function renderThumbCanvas(entry, canvas, targetWidth) {
    const pdfjsPage = await state.scratchPdfjsDoc.getPage(entry.pageIndex + 1);
    const base = pdfjsPage.getViewport({ scale: 1 });
    const scale = targetWidth / base.width;
    await renderPdfPageHiDPI(pdfjsPage, canvas, scale);
  }

  /* ---------------- Smart AI / Heuristic Typography Matcher ---------------- */
  function inferFontKey(fontName = "", parsedFont = null) {
    const n = String(fontName || "").toLowerCase();
    const ps = String(parsedFont?.postscriptName || parsedFont?.fullName || parsedFont?.familyName || "").toLowerCase();
    const combined = `${n} ${ps}`;
    const bold = /bold|black|heavy|demi|semibold|extrabold|[6789]00/i.test(combined);

    // 1. Exact & Metric-Compatible Family Matches
    if (/eb\s*garamond|adobe\s*garamond|sabon/.test(combined)) return "ebgaramond";
    if (/cormorant|garamond/.test(combined)) return "cormorant";
    if (/baskerville/.test(combined)) return "librebaskerville";
    if (/caslon/.test(combined)) return "caslon";
    if (/bodoni/.test(combined)) return "bodoni";
    if (/didot|playfair/.test(combined)) return "playfair";
    if (/fraunces|cooper|ogg|editorial/.test(combined)) return "fraunces";
    if (/clarendon|besley|zilla|century\s*schoolbook/.test(combined)) return "besley";
    if (/rockwell|arvo|rokkitt|slab/.test(combined)) return "arvo";
    if (/minion|palatino|book\s*antiqua|crimson|source\s*serif/.test(combined)) return "crimson";
    if (/georgia|cambria|caladea|merriweather|lora/.test(combined)) return "lora";
    if (/times|term|liberation\s*serif|tinos| Roman\b/i.test(combined)) return "tinos";

    // 2. Monospace Matches
    if (/fira\s*code|cascadia|jetbrains|operator\s*mono/.test(combined)) return "firacode";
    if (/ibm\s*plex\s*mono|sf\s*mono|menlo|monaco/.test(combined)) return "ibmplexmono";
    if (/space\s*mono|apercu\s*mono/.test(combined)) return "spacemono";
    if (/courier|consolas|lucon|liberation\s*mono|cousine|mono/.test(combined)) return "cousine";

    // 3. Sans-Serif Specific Matches
    if (/futura|jost|century\s*gothic|avant\s*garde|spartan/.test(combined)) return "jost";
    if (/gotham|montserrat|proxima|metropolis/.test(combined)) return "montserrat";
    if (/circular|dm\s*sans|avenir|nunito|mulish|satoshi/.test(combined)) return "dmsans";
    if (/jakarta|geist|sohne|instrument\s*sans/.test(combined)) return "plusjakarta";
    if (/gill\s*sans|lato|cabin|optima/.test(combined)) return "lato";
    if (/fira\s*sans|meta|myriad|pt\s*sans|source\s*sans|open\s*sans|segoe|trebuchet|verdana|tahoma/.test(combined)) return "firasans";
    if (/akzidenz|work\s*sans|archivo|public\s*sans/.test(combined)) return "worksans";
    if (/roboto|univers|din|bahnschrift|franklin/.test(combined)) return "roboto";
    if (/calibri|carlito|arial|arimo|liberation\s*sans/.test(combined)) return "arimo";
    if (/inter|helvetica|neue\s*haas|nimbus\s*sans|swiss/.test(combined)) return "inter";

    // 4. Structural Fontkit Table Heuristics (when PDF strips font names to "F1", "C2_0", etc.)
    if (parsedFont) {
      const isMono = Boolean(parsedFont.post?.isFixedPitch) || (parsedFont["OS/2"]?.panose?.[3] === 9);
      if (isMono) return "cousine";

      const panoseFamily = parsedFont["OS/2"]?.panose?.[0];
      const panoseSerif = parsedFont["OS/2"]?.panose?.[1];
      // PANOSE serif styles 2..10 indicate Serif; 11..15 indicate Sans-Serif
      if (panoseFamily === 2 && panoseSerif >= 2 && panoseSerif <= 10) {
        return "tinos";
      }
      // Check x-height to cap-height ratio for geometric vs humanist sans
      const capH = parsedFont["OS/2"]?.sCapHeight || parsedFont.capHeight || 700;
      const xH = parsedFont["OS/2"]?.sxHeight || parsedFont.xHeight || 500;
      const ratio = xH / Math.max(1, capH);
      if (ratio < 0.66) return "jost"; // Geometric sans typically has lower x-height
      if (ratio > 0.74) return "inter"; // High x-height neo-grotesque
    }

    if (/\bserif\b/.test(combined) && !/sans[- ]?serif/.test(combined)) return "tinos";
    return bold ? "inter" : "arimo";
  }

  /** Computes the most used fonts on a page so we can surface them at the top
   *  of the Font dropdown under "✨ Detected in this PDF". */
  function computePageFontRecommendations(entryId, items) {
    const counts = new Map();
    for (const it of items) {
      const key = it.fontKey || "inter";
      const charWeight = Math.max(1, (it.text || "").trim().length);
      const prev = counts.get(key) || { fontKey: key, weightCount: 0, totalSize: 0, items: 0, boldCount: 0 };
      prev.weightCount += charWeight;
      prev.totalSize += (it.fontSize || 12) * charWeight;
      prev.items += 1;
      if (it.isBold) prev.boldCount += charWeight;
      counts.set(key, prev);
    }
    const ranked = [...counts.values()]
      .sort((a, b) => b.weightCount - a.weightCount)
      .slice(0, 4)
      .map((r) => ({
        fontKey: r.fontKey,
        avgSize: Math.round(r.totalSize / Math.max(1, r.weightCount)),
        mostlyBold: r.boldCount > r.weightCount * 0.6,
      }));
    state.pageFontRecommendations[entryId] = ranked;
    return ranked;
  }

  /** Given an (x, y) click point on a page, finds the nearest existing text line
   *  or dominant body style so new text boxes automatically match the PDF! */
  async function detectContextualStyleAtPoint(entry, px, py) {
    const items = await discoverTextItems(entry);
    if (!items || !items.length) {
      return { fontKey: "inter", fontSize: 12, isBold: false, color: "#1c2026", matchedLabel: "Inter" };
    }

    // Find the spatially closest text item (weighting vertical proximity more strongly
    // so clicking on or right below a bullet line matches that paragraph's style)
    let bestItem = null;
    let bestDist = Infinity;
    for (const it of items) {
      const cx = Math.max(it.x, Math.min(px, it.x + it.w));
      const cy = Math.max(it.y, Math.min(py, it.y + it.h));
      const dx = px - cx;
      const dy = (py - cy) * 2.2; // favor same-line / adjacent-line items
      const dist = Math.hypot(dx, dy);
      if (dist < bestDist) {
        bestDist = dist;
        bestItem = it;
      }
    }

    // If the user clicked far away from any text (> 120pt), use the page's #1 dominant body font
    const recs = state.pageFontRecommendations[entry.id] || computePageFontRecommendations(entry.id, items);
    if (!bestItem || bestDist > 120) {
      const topRec = recs[0] || { fontKey: "inter", avgSize: 11, mostlyBold: false };
      const reg = FONT_REGISTRY[topRec.fontKey] || FONT_REGISTRY.inter;
      return {
        fontKey: topRec.fontKey,
        fontSize: Math.min(36, Math.max(8, Math.round(topRec.avgSize || 11))),
        isBold: false,
        color: "#1c2026",
        matchedLabel: reg.label.split(" (")[0],
      };
    }

    // Sample the actual ink color of the nearest text item
    const bgColor = await sampleBackgroundColor(entry, bestItem.x, bestItem.y, bestItem.w, bestItem.h);
    const inkColor = await sampleTextColor(entry, bestItem, bgColor);
    const fontKey = bestItem.fontKey in FONT_REGISTRY ? bestItem.fontKey : "inter";
    const reg = FONT_REGISTRY[fontKey] || FONT_REGISTRY.inter;

    return {
      fontKey,
      fontSize: Math.min(72, Math.max(7, Math.round(bestItem.fontSize || 11))),
      isBold: Boolean(bestItem.isBold),
      color: inkColor || "#1c2026",
      matchedLabel: reg.label.split(" (")[0],
    };
  }

  /* ---------------- Added Annotations (Text / Image / Signature / Cover) ---------------- */
  function renderAnnotEl(entry, annot) {
    const el = document.createElement("div");
    const kindClass = annot.type === "text" ? "text-annot" : annot.type === "whiteout" ? "whiteout-annot" : "image-annot";
    el.className = "annot " + kindClass + (state.selectedAnnotId === annot.id ? " selected" : "");
    el.dataset.id = annot.id;
    el.style.left = annot.x * state.scale + "px";
    el.style.top = annot.y * state.scale + "px";
    el.style.width = annot.w * state.scale + "px";
    if (annot.type === "image" || annot.type === "whiteout") el.style.height = annot.h * state.scale + "px";

    if (annot.type === "text") {
      const body = document.createElement("div");
      body.className = "annot-text-body";
      body.contentEditable = "true";
      body.spellcheck = false;
      body.dataset.placeholder = "Type here…";
      body.style.fontSize = annot.fontSize * state.scale + "px";
      body.style.color = annot.color || "#1c2026";
      const fontDef = FONT_REGISTRY[annot.fontKey] || FONT_REGISTRY.inter;
      body.style.fontFamily = fontDef.family;
      body.style.fontWeight = (annot.isBold || fontDef.weight === "700") ? "700" : "400";
      body.textContent = annot.text || "";

      let typedYet = false;
      body.addEventListener("input", () => {
        if (!typedYet) { pushHistory(); typedYet = true; }
        annot.text = body.innerText.replace(/\r/g, "");
      });
      body.addEventListener("focus", () => {
        typedYet = false;
        selectAnnot(entry, annot, el);
      });
      body.addEventListener("click", (e) => e.stopPropagation());
      body.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Escape") {
          body.blur();
          el.classList.remove("selected");
          state.selectedAnnotId = null;
          contextPanel.hidden = true;
        }
      });
      el.appendChild(body);
    } else if (annot.type === "whiteout") {
      el.style.background = annot.bgColor || "#fff";
    } else {
      const img = document.createElement("img");
      img.src = annot.dataUrl;
      el.appendChild(img);
    }

    const del = document.createElement("button");
    del.className = "delete-handle";
    del.type = "button";
    del.contentEditable = "false";
    del.textContent = "✕";
    del.title = "Delete (Del)";
    del.addEventListener("pointerdown", (e) => e.stopPropagation());
    del.addEventListener("click", (e) => {
      e.stopPropagation();
      pushHistory();
      state.annotations[entry.id] = state.annotations[entry.id].filter((a) => a.id !== annot.id);
      if (state.selectedAnnotId === annot.id) state.selectedAnnotId = null;
      el.remove();
      contextPanel.hidden = true;
    });
    el.appendChild(del);

    const resize = document.createElement("div");
    resize.className = "resize-handle";
    resize.contentEditable = "false";
    resize.title = "Drag to resize";
    el.appendChild(resize);

    wireDrag(el, entry, annot);
    wireResize(resize, el, entry, annot);
    el.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      selectAnnot(entry, annot, el);
    });
    el.addEventListener("click", (e) => e.stopPropagation());

    return el;
  }

  function selectAnnot(entry, annot, el) {
    $$(".annot.selected, .pdf-image-hit.selected, .pdf-image-patch.selected").forEach((n) => n.classList.remove("selected"));
    el.classList.add("selected");
    state.selectedAnnotId = annot.id;
    state.selectedExisting = null;
    showContextPanelFor(annot, entry);
  }

  function buildFontSelectOptions(currentKey, entryId = null) {
    const groups = {
      "Standard PDF": ["helv", "helvBold", "times", "courier", "hand"],
      "Sans: Swiss & Grotesque": ["inter", "roboto", "arimo", "worksans"],
      "Sans: Modern & Geometric": ["montserrat", "jost", "dmsans", "plusjakarta"],
      "Sans: Humanist": ["lato", "firasans"],
      "Serif: Classic & Book": ["tinos", "ebgaramond", "cormorant", "librebaskerville", "caslon", "lora", "crimson"],
      "Serif: Editorial & Slab": ["playfair", "bodoni", "fraunces", "besley", "arvo"],
      "Monospace / Code": ["cousine", "firacode", "ibmplexmono", "spacemono"]
    };

    let html = "";
    const recs = entryId ? (state.pageFontRecommendations[entryId] || []) : [];
    if (recs.length) {
      html += `<optgroup label="✨ Detected in this PDF (AI Match)">`;
      for (const r of recs) {
        const item = FONT_REGISTRY[r.fontKey];
        if (!item) continue;
        const sel = r.fontKey === currentKey ? "selected" : "";
        html += `<option value="${r.fontKey}" ${sel}>★ ${escapeHtml(item.label)} (~${r.avgSize}pt)</option>`;
      }
      html += `</optgroup>`;
    }

    for (const [groupName, keys] of Object.entries(groups)) {
      html += `<optgroup label="${groupName}">`;
      for (const k of keys) {
        const item = FONT_REGISTRY[k];
        if (!item) continue;
        const sel = (!recs.some((r) => r.fontKey === currentKey) && k === currentKey) ? "selected" : "";
        html += `<option value="${k}" ${sel}>${escapeHtml(item.label)}</option>`;
      }
      html += `</optgroup>`;
    }
    return html;
  }

  function showContextPanelFor(annot, entry = null) {
    contextPanel.hidden = false;
    if (annot.type === "whiteout") {
      contextPanel.innerHTML = `<span class="context-copy">Cover box selected — drag to move, corner handle to resize, or press Delete to remove.</span>`;
      return;
    }
    if (annot.type !== "text") {
      contextPanel.innerHTML = `<span class="context-copy">Image / Signature selected — drag to move, corner handle to resize, or press Delete to remove.</span>`;
      return;
    }

    const activeEntry = entry || state.plan.find((e) => (state.annotations[e.id] || []).some((a) => a.id === annot.id));
    contextPanel.innerHTML = `
      <label>Font
        <select id="ctx-font">
          ${buildFontSelectOptions(annot.fontKey, activeEntry?.id)}
        </select>
      </label>
      <label>Size <input type="number" id="ctx-size" min="6" max="96" step="1" /></label>
      <button type="button" class="btn btn-sm ${annot.isBold ? "btn-primary" : "btn-ghost"}" id="ctx-bold" title="Toggle Bold"><strong>B</strong></button>
      <label>Color <input type="color" id="ctx-color" /></label>
      <button type="button" class="btn btn-ghost btn-sm" id="ctx-ai-match" title="Auto-detect font, size & color from nearby PDF text">✨ Auto-match nearby text</button>
    `;
    $("#ctx-font").value = annot.fontKey in FONT_REGISTRY ? annot.fontKey : "inter";
    $("#ctx-size").value = annot.fontSize;
    $("#ctx-color").value = annot.color || "#1c2026";

    const updateLiveStyle = () => {
      const activeBody = pageScroll.querySelector(`[data-id="${annot.id}"] .annot-text-body`);
      if (activeBody) {
        const fontDef = FONT_REGISTRY[annot.fontKey] || FONT_REGISTRY.inter;
        activeBody.style.fontFamily = fontDef.family;
        activeBody.style.fontWeight = (annot.isBold || fontDef.weight === "700") ? "700" : "400";
        activeBody.style.fontSize = annot.fontSize * state.scale + "px";
        activeBody.style.color = annot.color;
      }
    };

    $("#ctx-font").addEventListener("change", (e) => {
      pushHistory();
      annot.fontKey = e.target.value;
      if (annot.fontKey === "helvBold") annot.isBold = true;
      updateLiveStyle();
    });
    $("#ctx-size").addEventListener("input", (e) => {
      annot.fontSize = Math.min(96, Math.max(6, Number(e.target.value) || 14));
      updateLiveStyle();
    });
    $("#ctx-size").addEventListener("change", () => pushHistory());
    $("#ctx-bold").addEventListener("click", () => {
      pushHistory();
      annot.isBold = !annot.isBold;
      $("#ctx-bold").className = `btn btn-sm ${annot.isBold ? "btn-primary" : "btn-ghost"}`;
      updateLiveStyle();
    });
    $("#ctx-color").addEventListener("input", (e) => {
      annot.color = e.target.value;
      updateLiveStyle();
    });
    $("#ctx-color").addEventListener("change", () => pushHistory());

    $("#ctx-ai-match").addEventListener("click", async () => {
      if (!activeEntry) return;
      pushHistory();
      const detected = await detectContextualStyleAtPoint(activeEntry, annot.x, annot.y);
      annot.fontKey = detected.fontKey;
      annot.fontSize = detected.fontSize;
      annot.isBold = detected.isBold;
      annot.color = detected.color;
      showContextPanelFor(annot, activeEntry);
      updateLiveStyle();
      showToast(`✨ Matched PDF style: ${detected.matchedLabel} (${detected.fontSize}pt${detected.isBold ? ", Bold" : ""})`, 2600);
    });
  }

  function wireDrag(el, entry, annot) {
    let dragging = false, moved = false, pointerId = null, startX = 0, startY = 0, origX = 0, origY = 0;
    el.addEventListener("pointerdown", (e) => {
      if (state.toolMode !== "select" || e.target.closest(".resize-handle") || e.target.closest(".delete-handle")) return;
      const textBody = e.target.closest(".annot-text-body");
      if (textBody && document.activeElement === textBody) return;

      dragging = true;
      moved = false;
      pointerId = e.pointerId;
      startX = e.clientX; startY = e.clientY;
      origX = annot.x; origY = annot.y;
      e.stopPropagation();
    });
    window.addEventListener("pointermove", (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const dx = (e.clientX - startX) / state.scale;
      const dy = (e.clientY - startY) / state.scale;
      if (!moved && Math.hypot(dx, dy) > 2.5) {
        pushHistory();
        moved = true;
        try { el.setPointerCapture(pointerId); } catch (_) {}
      }
      if (!moved) return;
      annot.x = origX + dx; annot.y = origY + dy;
      el.style.left = annot.x * state.scale + "px";
      el.style.top = annot.y * state.scale + "px";
    });
    window.addEventListener("pointerup", (e) => {
      if (e.pointerId === pointerId) dragging = false;
    });
  }

  function wireResize(handle, el, entry, annot) {
    let resizing = false, moved = false, startX = 0, startY = 0, origW = 0, origH = 0;
    handle.addEventListener("pointerdown", (e) => {
      resizing = true;
      moved = false;
      startX = e.clientX; startY = e.clientY;
      origW = annot.w; origH = annot.h || 24;
      handle.setPointerCapture(e.pointerId);
      e.stopPropagation();
    });
    handle.addEventListener("pointermove", (e) => {
      if (!resizing) return;
      const dw = (e.clientX - startX) / state.scale;
      const dh = (e.clientY - startY) / state.scale;
      if (!moved && Math.hypot(dw, dh) > 1) {
        pushHistory();
        moved = true;
      }
      if (!moved) return;
      annot.w = Math.max(30, origW + dw);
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

  function detectBoldFromFontMetadata(familyEvidence, parsedFont, pdfStyle) {
    if (/bold|black|heavy|demi|semibold|extrabold|medium|-b\b|_b\b/i.test(familyEvidence)) {
      return true;
    }
    if (parsedFont) {
      const weightClass = parsedFont["OS/2"]?.usWeightClass || parsedFont.usWeightClass || 0;
      if (weightClass >= 600) return true;
      const psName = String(parsedFont.postscriptName || parsedFont.fullName || parsedFont.subfamilyName || "");
      if (/bold|black|heavy|demi|semibold/i.test(psName)) return true;
      if (parsedFont.head?.macStyle && (parsedFont.head.macStyle & 1)) return true;
    }
    if (pdfStyle?.fontWeight && (Number(pdfStyle.fontWeight) >= 600 || /bold/i.test(String(pdfStyle.fontWeight)))) {
      return true;
    }
    return false;
  }

  async function discoverTextItems(entry) {
    if (state.existingTextItems[entry.id]?.length) return state.existingTextItems[entry.id];
    const page = await state.scratchPdfjsDoc.getPage(entry.pageIndex + 1);
    const content = await page.getTextContent({ normalizeWhitespace: false, disableCombineTextItems: true });
    const { height: ph } = pageDispSize(entry);
    const rawItems = [];

    for (let i = 0; i < content.items.length; i++) {
      const item = content.items[i];
      const text = item.str || "";
      if (!text.trim() || !item.transform) continue;

      const fs = Math.min(96, Math.max(4, Math.hypot(item.transform[0], item.transform[1])));
      const angle = Math.atan2(item.transform[1], item.transform[0]);
      if (Math.abs(angle) > 0.08) continue;

      const x = item.transform[4];
      const baselineY = item.transform[5];
      const ascent = fs * 0.82;
      const h = Math.max(item.height || fs * 1.15, fs * 1.05);
      const y = (ph - baselineY) - ascent;
      const w = Math.max(item.width || 1, 2);

      let pdfFont = null;
      try { pdfFont = item.fontName ? page.commonObjs.get(item.fontName) : null; } catch (_) {}
      const rawNames = [item.fontName, pdfFont?.name, pdfFont?.loadedName].filter(Boolean).join(" ");
      const fallbackNames = [pdfFont?.fallbackName].filter(Boolean).join(" ");
      const realName = /[A-Za-z]{3,}/.test(rawNames) ? rawNames : fallbackNames;
      const fontData = pdfFont?.data || pdfFont?.file || pdfFont?.fontData || null;
      const pdfStyle = content.styles?.[item.fontName] || null;
      const pdfFamily = pdfStyle?.fontFamily || pdfFont?.fallbackName || pdfFont?.name || "";

      let embeddedFontFamily = "";
      let embeddedFontSubfamily = "";
      let parsedFont = null;
      try {
        if (fontData && window.fontkit?.create) {
          parsedFont = window.fontkit.create(fontData instanceof Uint8Array ? fontData : new Uint8Array(fontData));
          embeddedFontFamily = parsedFont.familyName || parsedFont.fullName || "";
          embeddedFontSubfamily = parsedFont.subfamilyName || "";
        }
      } catch (_) {}

      const familyEvidence = `${embeddedFontFamily} ${embeddedFontSubfamily} ${realName} ${pdfFont?.name || ""} ${pdfFont?.loadedName || ""} ${pdfFamily}`;
      const isBold = detectBoldFromFontMetadata(familyEvidence, parsedFont, pdfStyle);
      const isItalic = /italic|oblique/i.test(familyEvidence) || Boolean(parsedFont?.head?.macStyle && (parsedFont.head.macStyle & 2));
      const fontKey = inferFontKey(familyEvidence, parsedFont);

      rawItems.push({
        id: "txt-" + i,
        text,
        x, y, w, h,
        fontSize: fs,
        fontKey,
        isBold,
        isItalic,
        fontName: item.fontName || "",
        pdfFamily,
        embeddedFontFamily,
        embeddedFontSubfamily,
        browserFamily: (FONT_REGISTRY[fontKey] || FONT_REGISTRY.inter).family,
        fontData,
        baselineY,
      });
    }

    const merged = [];
    for (const cur of rawItems) {
      const prev = merged[merged.length - 1];
      if (prev) {
        const sameBaseline = Math.abs(prev.baselineY - cur.baselineY) <= Math.max(1.8, prev.fontSize * 0.28);
        const sameSize = Math.abs(prev.fontSize - cur.fontSize) <= Math.max(0.4, prev.fontSize * 0.1);
        const sameFont = (prev.fontName && cur.fontName && prev.fontName === cur.fontName) ||
                         (prev.fontKey === cur.fontKey && prev.isBold === cur.isBold && prev.isItalic === cur.isItalic);
        const gap = cur.x - (prev.x + prev.w);
        const maxWordGap = Math.max(4.0, prev.fontSize * 0.45);
        if (sameBaseline && sameSize && sameFont && gap >= -3 && gap <= maxWordGap) {
          const needsSpace = !/[\s-]$/.test(prev.text) && !/^[\s.,;:!?)]/.test(cur.text) && gap > Math.max(0.8, prev.fontSize * 0.14);
          prev.text = prev.text + (needsSpace ? " " : "") + cur.text;
          const newRight = Math.max(prev.x + prev.w, cur.x + cur.w);
          prev.x = Math.min(prev.x, cur.x);
          prev.w = newRight - prev.x;
          prev.y = Math.min(prev.y, cur.y);
          prev.h = Math.max(prev.h, cur.h);
          continue;
        }
      }
      merged.push({ ...cur, w: cur.w + 1 });
    }

    state.existingTextItems[entry.id] = merged;
    computePageFontRecommendations(entry.id, merged);
    return merged;
  }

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
    try {
      const visible = visiblePageCanvases.get(entry.id);
      const canvas = visible || await getPageAnalysisCanvas(entry);
      const { width: pageW } = pageDispSize(entry);
      const factor = visible ? (canvas.width / pageW) : (state.pageAnalysisScales[entry.id] || 4);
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
    try {
      const visible = visiblePageCanvases.get(entry.id);
      const canvas = visible || await getPageAnalysisCanvas(entry);
      const { width: pageW } = pageDispSize(entry);
      const factor = visible ? (canvas.width / pageW) : (state.pageAnalysisScales[entry.id] || 4);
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

      pixels.sort((a, b) => b.contrast - a.contrast);
      const take = Math.max(8, Math.ceil(pixels.length * 0.08));
      const core = pixels.slice(0, take);

      let sr = 0, sg = 0, sb = 0, sw = 0;
      for (const p of core) {
        const weight = Math.pow(Math.max(0.001, p.contrast), 4);
        sr += p.r * weight; sg += p.g * weight; sb += p.b * weight; sw += weight;
      }
      let r = sr / sw, g = sg / sw, b = sb / sw;

      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      if (max < 55 && (max - min) < 10) return "#000000";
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
        $$(".annot.selected, .pdf-image-hit.selected, .pdf-image-patch.selected").forEach((n) => n.classList.remove("selected"));
        hit.classList.add("selected");
        state.selectedAnnotId = null;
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

  function getTextLineCluster(entry, target) {
    const items = state.existingTextItems[entry.id] || [];
    const cy = target.y + target.h / 2;
    const yTol = Math.max(2, target.fontSize * 0.45);
    const candidates = items
      .filter((it) => Math.abs((it.y + it.h / 2) - cy) <= yTol)
      .filter((it) => Math.abs((it.fontSize || target.fontSize) - target.fontSize) <= Math.max(0.35, target.fontSize * 0.08))
      .filter((it) => {
        if (Boolean(it.isBold) !== Boolean(target.isBold)) return false;
        const a = String(it.fontKey || it.fontName || "").toLowerCase();
        const b = String(target.fontKey || target.fontName || "").toLowerCase();
        return !a || !b || a === b;
      })
      .sort((a, b) => a.x - b.x);

    if (!candidates.length) return [target];

    const idx = Math.max(0, candidates.findIndex((it) => it.id === target.id));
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

  function clearActiveTextEditor(commit = true) {
    const active = state.activeTextEdit;
    if (!active) return;
    if (commit && active.input) {
      const value = "value" in active.input ? active.input.value : active.input.textContent;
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

  function getInlineEditBounds(entry, item, clusterItems = null) {
    const items = state.existingTextItems[entry.id] || [];
    const cluster = clusterItems || getTextLineCluster(entry, item);
    const clusterIds = new Set(cluster.map((c) => c.id));
    if (item.id) clusterIds.add(item.id);
    if (item.itemId) clusterIds.add(item.itemId);

    const clusterLeft = Math.min(item.x, ...cluster.map((c) => c.x));
    const clusterRight = Math.max(item.x + item.w, ...cluster.map((c) => c.x + c.w));
    const clusterSpanW = Math.max(item.w, clusterRight - clusterLeft);

    const cy = item.y + item.h / 2;
    const yTol = Math.max(2.5, item.fontSize * 0.65);
    const sameLine = items
      .filter((it) => !clusterIds.has(it.id))
      .filter((it) => Math.abs((it.y + it.h / 2) - cy) <= yTol)
      .sort((a, b) => a.x - b.x);

    const next = sameLine.find((it) => it.x >= clusterRight - 0.5);
    const pageWidth = pageDispSize(entry).width;
    const right = next ? Math.max(clusterRight, next.x - 1.5) : pageWidth - 1.5;
    return {
      next,
      clusterLeft,
      clusterRight,
      clusterSpanW,
      maxWidth: Math.max(clusterSpanW, right - clusterLeft),
      right,
    };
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
    renderAll().catch((err) => console.error("Could not refresh text edit", err));
  }

  function beginExistingTextEdit(entry, item, hit, overlay) {
    clearActiveTextEditor(true);
    pushHistory();

    const edit = state.existingTextEdits[entry.id][item.id];
    const originalItem = state.existingTextItems[entry.id]?.find((x) => x.id === item.id) || item;
    const clusterText = getTextClusterText(entry, originalItem);
    const originalText = edit?.originalText || clusterText || originalItem.text;

    const input = document.createElement("input");
    input.type = "text";
    input.className = "existing-text-editor";
    input.value = edit?.text ?? originalText;

    const { fontWeight, fontStyle, fontFamily } = fontCssFor(originalItem);
    const fontSizePx = originalItem.fontSize * state.scale;
    const liveCluster = getTextLineCluster(entry, originalItem);
    const clusterW = Math.max(originalItem.w, Math.max(...liveCluster.map((it) => it.x + it.w)) - Math.min(...liveCluster.map((it) => it.x)));
    const minWidthPx = Math.max(clusterW, 30) * state.scale;

    input.style.left = (originalItem.x * state.scale) + "px";
    input.style.top = (originalItem.y * state.scale - 2) + "px";
    input.style.height = Math.max(originalItem.h, originalItem.fontSize * 1.3) * state.scale + "px";
    input.style.fontSize = fontSizePx + "px";
    input.style.fontWeight = fontWeight;
    input.style.fontStyle = fontStyle;
    input.style.fontFamily = fontFamily;
    input.style.lineHeight = "1.1";
    input.style.color = "#111111";
    input.style.background = "#ffffff";
    input.style.padding = "0 4px";
    input.style.margin = "0";
    input.style.border = "none";
    input.spellcheck = false;

    function grow() {
      const text = input.value || "";
      const curFont = fontCssFor(originalItem);
      const measured = measureTextWidthPx(text, `${curFont.fontStyle} ${curFont.fontWeight} ${fontSizePx}px ${curFont.fontFamily}`);
      input.style.width = Math.max(minWidthPx, measured + 18) + "px";
    }
    grow();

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

    state.activeTextEdit = {
      entry,
      item: originalItem,
      hit,
      input,
      liveMask,
      originalText,
      hadExistingEdit: !!edit,
      editMeta: edit || {
        x: originalItem.x,
        y: originalItem.y,
        w: clusterW,
        h: originalItem.h,
        fontSize: originalItem.fontSize,
        fontKey: originalItem.fontKey,
        isBold: Boolean(originalItem.isBold),
        isItalic: Boolean(originalItem.isItalic),
        fontName: originalItem.fontName,
        fontFamily: originalItem.fontFamily,
        baselineY: originalItem.baselineY,
        originalText,
        clusterText: originalText,
        originalX: originalItem.x,
        originalY: originalItem.y,
        originalW: clusterW,
        originalH: originalItem.h,
        textColor: null,
        bgColor: null,
      }
    };

    sampleBackgroundColor(entry, originalItem.x, originalItem.y, clusterW, originalItem.h).then(async (bgColor) => {
      const textColor = await sampleTextColor(entry, originalItem, bgColor);
      if (state.activeTextEdit?.input !== input) return;
      state.activeTextEdit.editMeta.bgColor = bgColor;
      state.activeTextEdit.editMeta.textColor = textColor;
      input.style.background = bgColor;
      input.style.color = textColor;
      liveMask.style.background = bgColor;
    });

    input.addEventListener("pointerdown", (e) => e.stopPropagation());
    input.addEventListener("mousedown", (e) => e.stopPropagation());
    input.addEventListener("click", (e) => e.stopPropagation());

    requestAnimationFrame(() => {
      input.focus();
      input.select();
    });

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

    input.addEventListener("blur", () => {
      if (state.activeTextEdit?.input === input) {
        clearActiveTextEditor(true);
        renderAll();
      }
    });
  }

  function fontCssFor(item) {
    const key = String(item.fontKey || "inter");
    const reg = FONT_REGISTRY[key] || FONT_REGISTRY.inter;
    const isBold = Boolean(
      item.isBold ||
      /Bold|Black|Heavy|Demi|SemiBold/i.test(key) ||
      /Bold|Black|Heavy|Demi|SemiBold/i.test(item.pdfFamily || "") ||
      /Bold|Black|Heavy|Demi|SemiBold/i.test(item.embeddedFontSubfamily || "") ||
      /Bold|Black|Heavy|Demi|SemiBold/i.test(item.embeddedFontFamily || "")
    );
    const isItalic = Boolean(
      item.isItalic ||
      /Oblique|Italic/i.test(key) ||
      /Oblique|Italic/i.test(item.pdfFamily || "") ||
      /Oblique|Italic/i.test(item.embeddedFontSubfamily || "")
    );
    const fontWeight = isBold ? "700" : (reg.weight || "400");
    const fontStyle = isItalic ? "italic" : "normal";
    const fontFamily = item.browserFontFaceFamily
      ? `'${item.browserFontFaceFamily}', ${reg.family}`
      : reg.family;
    return { fontWeight, fontStyle, fontFamily, isBold, isItalic };
  }

  async function ensureBrowserFontFace(item, text = "") {
    if (!item.fontData || typeof FontFace === "undefined" || !document.fonts) {
      item.browserFontFaceFamily = null;
      return null;
    }

    try {
      let bytes;
      if (item.fontData instanceof Uint8Array) bytes = item.fontData;
      else if (item.fontData instanceof ArrayBuffer) bytes = new Uint8Array(item.fontData);
      else if (item.fontData?.buffer instanceof ArrayBuffer) bytes = new Uint8Array(item.fontData.buffer);
      else bytes = new Uint8Array(item.fontData);
      if (!bytes?.byteLength) {
        item.browserFontFaceFamily = null;
        return null;
      }

      if (text && window.fontkit?.create) {
        try {
          const parsed = window.fontkit.create(bytes);
          for (const ch of [...String(text)]) {
            if (ch === " ") continue;
            const cp = ch.codePointAt(0);
            if (cp != null && !parsed.hasGlyphForCodePoint(cp)) {
              item.browserFontFaceFamily = null;
              return null;
            }
          }
        } catch (_) {}
      }

      const isBold = Boolean(
        item.isBold ||
        /Bold|Black|Heavy|Demi|SemiBold/i.test(item.fontKey || item.pdfFamily || item.embeddedFontSubfamily || "")
      );
      const isItalic = Boolean(
        item.isItalic ||
        /Italic|Oblique/i.test(item.fontKey || item.pdfFamily || item.embeddedFontSubfamily || "")
      );
      const weight = isBold ? "700" : "400";
      const style = isItalic ? "italic" : "normal";

      const keyBase = String(item.fontName || item.embeddedFontFamily || "pdf-font")
        .replace(/[^a-z0-9_-]/gi, "_").slice(0, 40);
      const key = `PdfSourceFont_${keyBase}_${bytes.byteLength}_${weight}_${style}`;
      if (browserFontFaceCache.has(key)) {
        item.browserFontFaceFamily = key;
        return key;
      }

      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      const face = new FontFace(key, buffer, { weight, style });
      const loaded = await face.load();
      document.fonts.add(loaded);
      browserFontFaceCache.set(key, loaded);
      item.browserFontFaceFamily = key;
      return key;
    } catch (_) {
      item.browserFontFaceFamily = null;
      return null;
    }
  }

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
    hit.addEventListener("pointerdown", (e) => e.stopPropagation());
    hit.addEventListener("click", (e) => {
      e.stopPropagation();
      state.selectedAnnotId = null;
      contextPanel.hidden = true;
      state.selectedExisting = { type: "text", entryId: entry.id, itemId: item.id };
      beginExistingTextEdit(entry, item, hit, overlay);
    });
    return hit;
  }

  async function renderEditedTextRegion(entry, original, meta) {
    const source = await getPageAnalysisCanvas(entry);
    const scale = state.pageAnalysisScales[entry.id] || 4;
    const lineItems = getTextLineCluster(entry, original);
    const bounds = getInlineEditBounds(entry, original, lineItems);

    const clusterLeft = Math.min(original.x, ...lineItems.map((it) => it.x));
    const clusterRight = Math.max(original.x + original.w, ...lineItems.map((it) => it.x + it.w));
    const clusterSpanW = Math.max(original.w, clusterRight - clusterLeft);

    const text = String(meta.text || "");
    await ensureBrowserFontFace(original, text);
    const { fontWeight, fontStyle, fontFamily } = fontCssFor(original);
    const baseSize = Math.max(4, Number(original.fontSize) || 12);

    const measure = document.createElement("canvas").getContext("2d");
    measure.font = `${fontStyle} ${fontWeight} ${baseSize * scale}px ${fontFamily}`;
    const desiredTextWidthPt = measure.measureText(text || " ").width / scale;

    const isSingleFragment = Math.abs(original.w - clusterSpanW) > 4;
    const baseSpanW = isSingleFragment ? original.w : clusterSpanW;
    const baseLeft = isSingleFragment ? original.x : clusterLeft;

    const maxAllowedWidth = Math.max(baseSpanW, bounds.maxWidth);
    const textSpanW = Math.min(Math.max(baseSpanW, desiredTextWidthPt + 2), maxAllowedWidth);

    const regionX = Math.max(0, baseLeft - 1.0);
    const regionY = Math.max(0, Math.min(...lineItems.map((it) => it.y)) - 1.5);
    const regionBottom = Math.max(...lineItems.map((it) => it.y + it.h)) + 1.5;
    const regionH = Math.max(2, regionBottom - regionY);
    const regionW = Math.max(2, textSpanW + 2.0);

    const out = document.createElement("canvas");
    out.width = Math.max(1, Math.ceil(regionW * scale));
    out.height = Math.max(1, Math.ceil(regionH * scale));
    const ctx = out.getContext("2d");

    ctx.drawImage(
      source,
      Math.floor(regionX * scale), Math.floor(regionY * scale),
      Math.ceil(regionW * scale), Math.ceil(regionH * scale),
      0, 0, out.width, out.height
    );

    const bg = meta.bgColor || "#ffffff";
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, out.width, out.height);

    if (!text.trim()) {
      return { dataUrl: out.toDataURL("image/png"), width: regionW, height: regionH, x: regionX, y: regionY };
    }

    let drawSize = baseSize;
    if (desiredTextWidthPt > maxAllowedWidth) {
      drawSize = Math.max(baseSize * 0.85, baseSize * (maxAllowedWidth / desiredTextWidthPt));
    }

    const pageHeight = (await state.scratchPdfjsDoc.getPage(entry.pageIndex + 1)).view[3] || 0;
    const sourceBaselineFromTop = pageHeight - original.baselineY;
    const baselineInRegion = (sourceBaselineFromTop - regionY) * scale;

    ctx.font = `${fontStyle} ${fontWeight} ${drawSize * scale}px ${fontFamily}`;
    ctx.fillStyle = meta.textColor || "#000000";
    ctx.textBaseline = "alphabetic";
    const drawX = (baseLeft - regionX) * scale;
    ctx.fillText(text, drawX, baselineInRegion);

    return { dataUrl: out.toDataURL("image/png"), width: regionW, height: regionH, x: regionX, y: regionY };
  }

  async function renderTextPatch(entry, edit, overlay) {
    const patch = document.createElement("button");
    patch.type = "button";
    patch.className = "pdf-text-patch";
    patch.title = "Click to edit this text again";
    patch.setAttribute("aria-label", `Edited text: ${edit.text || "blank"}`);
    patch.style.padding = "0";
    patch.style.margin = "0";
    patch.style.border = "none";
    patch.style.outline = "none";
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
      patch.style.backgroundSize = "contain";
    } catch (err) {
      console.warn("Could not render committed text preview", err);
      patch.style.left = (original.x * state.scale) + "px";
      patch.style.top = (original.y * state.scale) + "px";
      patch.style.width = Math.max(1, original.w * state.scale) + "px";
      patch.style.height = Math.max(1, original.h * state.scale) + "px";
    }

    patch.addEventListener("pointerdown", (e) => e.stopPropagation());
    patch.addEventListener("click", (e) => {
      e.stopPropagation();
      beginExistingTextEdit(entry, original, patch, overlay);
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

  let renderToken = 0;

  async function renderAll() {
    if (!state.scratchDoc) return;
    const myToken = ++renderToken;
    visiblePageCanvases.clear();
    state.pageAnalysisCanvases = {};
    state.pageAnalysisScales = {};
    pageScroll.innerHTML = "";
    const countBadge = $("#editor-page-count");
    if (countBadge) countBadge.textContent = state.plan.length;

    for (const entry of state.plan) {
      if (myToken !== renderToken) return;
      const wrap = document.createElement("div");
      wrap.className = "page-wrap";
      wrap.dataset.entryId = entry.id;
      const canvas = document.createElement("canvas");
      wrap.appendChild(canvas);
      const overlay = document.createElement("div");
      overlay.className = "page-overlay mode-" + state.toolMode;
      wrap.appendChild(overlay);
      pageScroll.appendChild(wrap);

      const cssViewport = await renderPageCanvas(entry, canvas);
      visiblePageCanvases.set(entry.id, canvas);
      if (myToken !== renderToken) return;
      overlay.style.width = Math.floor(cssViewport.width) + "px";
      overlay.style.height = Math.floor(cssViewport.height) + "px";

      if (state.toolMode === "select") {
        await renderExistingTextHits(entry, overlay);
        if (myToken !== renderToken) return;
        await renderExistingImageHits(entry, overlay);
        if (myToken !== renderToken) return;
      } else {
        // Ensure text items are discovered even in "text" mode so AI font matching works!
        await discoverTextItems(entry);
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
        <span class="thumb-index">Page ${idx + 1}</span>
        <span>
          <button type="button" data-act="rotL" title="Rotate counter-clockwise">⟲</button>
          <button type="button" data-act="rotR" title="Rotate clockwise">⟳</button>
          <button type="button" data-act="del" title="Delete page">🗑</button>
        </span>`;
      item.appendChild(bar);
      thumbList.appendChild(item);
      renderThumbCanvas(entry, canvas, 160);

      canvas.addEventListener("click", () => {
        const targetWrap = pageScroll.querySelector(`[data-entry-id="${entry.id}"]`);
        if (targetWrap) targetWrap.scrollIntoView({ behavior: "smooth", block: "start" });
      });

      bar.querySelector('[data-act="del"]').addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.plan.length <= 1) { showToast("A PDF needs at least one page."); return; }
        pushHistory();
        state.plan = state.plan.filter((e) => e.id !== entry.id);
        renderAll();
      });
      bar.querySelector('[data-act="rotL"]').addEventListener("click", (e) => { e.stopPropagation(); rotatePlanEntry(entry, "left"); });
      bar.querySelector('[data-act="rotR"]').addEventListener("click", (e) => { e.stopPropagation(); rotatePlanEntry(entry, "right"); });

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
      if (w < 5 || h < 5) return;
      pushHistory();
      const annot = {
        id: uid(), type: "whiteout",
        x: left / state.scale, y: top / state.scale,
        w: w / state.scale, h: h / state.scale, bgColor: "#ffffff",
      };
      state.annotations[entry.id].push(annot);
      state.selectedAnnotId = annot.id;
      sampleBackgroundColor(entry, annot.x, annot.y, annot.w, annot.h, 3).then((bgColor) => {
        annot.bgColor = bgColor;
        renderAll();
      });
      setToolMode("select");
    }
    window.addEventListener("pointermove", update);
    window.addEventListener("pointerup", finish, { once: true });
  }

  async function onOverlayClick(e, entry, overlay) {
    if (e.target !== overlay) return;
    const rect = overlay.getBoundingClientRect();
    const px = (e.clientX - rect.left) / state.scale;
    const py = (e.clientY - rect.top) / state.scale;

    if (state.toolMode === "select") {
      if (state.activeTextEdit) clearActiveTextEditor(true);
      state.selectedAnnotId = null;
      state.selectedExisting = null;
      $$(".annot.selected, .pdf-image-hit.selected, .pdf-image-patch.selected").forEach((n) => n.classList.remove("selected"));
      contextPanel.hidden = true;
      return;
    }

    if (state.toolMode === "text") {
      pushHistory();
      // Smart AI Font Detection: automatically match the font, size, weight & ink color
      // of the surrounding PDF content where the user clicked!
      const detected = await detectContextualStyleAtPoint(entry, px, py);
      const annot = {
        id: uid(),
        type: "text",
        x: px,
        y: py,
        w: 220,
        h: Math.max(24, detected.fontSize * 1.4),
        text: "",
        fontSize: detected.fontSize,
        color: detected.color,
        fontKey: detected.fontKey,
        isBold: detected.isBold,
      };
      state.annotations[entry.id].push(annot);
      state.selectedAnnotId = annot.id;
      state.toolMode = "select";
      $$(".rail-btn[data-tool-mode]").forEach((b) => b.classList.toggle("active", b.dataset.toolMode === "select"));
      showToast(`✨ Auto-matched PDF font: ${detected.matchedLabel} (${detected.fontSize}pt${detected.isBold ? ", Bold" : ""})`, 2800);
      renderAll().then(() => {
        const el = pageScroll.querySelector(`[data-id="${annot.id}"]`);
        const body = el?.querySelector(".annot-text-body");
        if (el && body) {
          selectAnnot(entry, annot, el);
          requestAnimationFrame(() => body.focus());
        }
      });
    } else if (state.toolMode === "image") {
      state.pendingPlacePoint = { entryId: entry.id, x: px, y: py };
      $("#editor-image-input").click();
    } else if (state.toolMode === "signature") {
      state.pendingPlacePoint = { entryId: entry.id, x: px, y: py };
      SignaturePad.open().then((res) => {
        if (res && state.pendingPlacePoint) placeImageAnnot(res, state.pendingPlacePoint);
        state.pendingPlacePoint = null;
        setToolMode("select");
      });
    }
  }

  function placeImageAnnot(res, point) {
    pushHistory();
    const targetW = Math.min(200, Math.max(90, res.width * 0.35));
    const targetH = targetW * (res.height / Math.max(1, res.width));
    const annot = { id: uid(), type: "image", x: Math.max(0, point.x - targetW / 2), y: Math.max(0, point.y - targetH / 2), w: targetW, h: targetH, dataUrl: res.dataUrl };
    state.annotations[point.entryId].push(annot);
    state.selectedAnnotId = annot.id;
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
    if (mode === "text") showToast("Click anywhere on a page — AI will auto-match the surrounding font & size.", 2600);
    else if (mode === "image") showToast("Click on a page where you want to place the image.", 2200);
    else if (mode === "signature") showToast("Click on a page where you want to sign.", 2200);
    else if (mode === "whiteout") showToast("Click and drag a box to cover existing content.", 2200);
    renderAll();
  }

  $$(".rail-btn[data-tool-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setToolMode(btn.dataset.toolMode);
    });
  });

  $("#btn-toggle-pages").addEventListener("click", () => $("#page-panel").classList.toggle("open"));
  $("#zoom-in").addEventListener("click", () => { state.scale = Math.min(3, state.scale * 1.15); renderAll(); });
  $("#zoom-out").addEventListener("click", () => { state.scale = Math.max(0.6, state.scale / 1.15); renderAll(); });
  $("#zoom-level").addEventListener("click", () => { state.scale = 1.3; renderAll(); });

  $("#btn-undo").addEventListener("click", undo);
  $("#btn-redo").addEventListener("click", redo);

  document.addEventListener("keydown", (e) => {
    if (shell.hidden || $("#sig-modal")?.open) return;
    const activeEl = document.activeElement;
    const isEditingText = ["INPUT", "TEXTAREA", "SELECT"].includes(activeEl?.tagName) || activeEl?.isContentEditable;

    if (e.key === "Escape" && !isEditingText) {
      state.selectedAnnotId = null;
      state.selectedExisting = null;
      contextPanel.hidden = true;
      if (state.toolMode !== "select") setToolMode("select");
      else $$(".annot.selected, .pdf-image-hit.selected, .pdf-image-patch.selected").forEach((n) => n.classList.remove("selected"));
      return;
    }

    if ((e.key === "Delete" || e.key === "Backspace") && !isEditingText) {
      if (state.selectedAnnotId) {
        e.preventDefault();
        pushHistory();
        for (const entry of state.plan) {
          state.annotations[entry.id] = (state.annotations[entry.id] || []).filter((a) => a.id !== state.selectedAnnotId);
        }
        state.selectedAnnotId = null;
        contextPanel.hidden = true;
        renderAll();
        return;
      }
      const sel = state.selectedExisting;
      if (sel?.type === "image") {
        e.preventDefault();
        const removeBtn = $("#ctx-remove-existing-image");
        if (removeBtn) removeBtn.click();
        return;
      }
    }

    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key !== "z" && key !== "y") return;
    e.preventDefault();
    if (activeEl?.classList?.contains("existing-text-editor")) clearActiveTextEditor(true);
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
    ctx.font = pxSize + "px 'Caveat', cursive";
    ctx.fillStyle = color;
    ctx.textBaseline = "alphabetic";
    ctx.fillText(text, 20, pxSize * 1.05);
    return { dataUrl: off.toDataURL("image/png"), pxSize, width: off.width, height: off.height };
  }

  /** Renders a multi-line added text annotation via high-res canvas when Bold
   *  or custom Google Fonts are used, guaranteeing 100% visual fidelity between
   *  browser screen and exported PDF (including bold weights & Unicode). */
  function rasterizeAddedTextAnnot(annot) {
    const scale = 4;
    const fontDef = FONT_REGISTRY[annot.fontKey] || FONT_REGISTRY.inter;
    const weight = (annot.isBold || fontDef.weight === "700") ? "700" : "400";
    const fontSize = Number(annot.fontSize) || 14;
    const lineHeight = fontSize * 1.25;
    const maxW = Math.max(40, Number(annot.w) || 180);

    const measure = document.createElement("canvas").getContext("2d");
    measure.font = `${weight} ${fontSize * scale}px ${fontDef.family}`;

    const lines = [];
    for (const paragraph of String(annot.text || "").split("\n")) {
      let line = "";
      for (const word of paragraph.split(" ")) {
        const test = line ? line + " " + word : word;
        if (measure.measureText(test).width / scale > (maxW - 8) && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      lines.push(line);
    }

    const totalH = Math.max(lineHeight, lines.length * lineHeight + 6);
    const out = document.createElement("canvas");
    out.width = Math.max(1, Math.ceil(maxW * scale));
    out.height = Math.max(1, Math.ceil(totalH * scale));
    const ctx = out.getContext("2d");
    ctx.font = `${weight} ${fontSize * scale}px ${fontDef.family}`;
    ctx.fillStyle = annot.color || "#1c2026";
    ctx.textBaseline = "top";

    let y = 3 * scale;
    for (const ln of lines) {
      ctx.fillText(ln, 6 * scale, y);
      y += lineHeight * scale;
    }

    return {
      dataUrl: out.toDataURL("image/png"),
      width: maxW,
      height: totalH,
    };
  }

  async function buildOutputDoc() {
    const outDoc = await PDFDocument.create();
    outDoc.registerFontkit(fontkit);

    const imgCache = {};
    async function getImage(dataUrl) {
      if (imgCache[dataUrl]) return imgCache[dataUrl];
      if (dataUrl.startsWith("data:image/png") || dataUrl.startsWith("data:image/jpeg") || dataUrl.startsWith("data:image/jpg")) {
        const isPng = dataUrl.startsWith("data:image/png");
        const base64 = dataUrl.split(",")[1];
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        imgCache[dataUrl] = isPng ? await outDoc.embedPng(bytes) : await outDoc.embedJpg(bytes);
        return imgCache[dataUrl];
      }
      const img = await loadImageEl(dataUrl);
      const c = document.createElement("canvas");
      c.width = img.naturalWidth || img.width;
      c.height = img.naturalHeight || img.height;
      c.getContext("2d").drawImage(img, 0, 0);
      const pngUrl = c.toDataURL("image/png");
      const base64 = pngUrl.split(",")[1];
      const bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
      imgCache[dataUrl] = await outDoc.embedPng(bytes);
      return imgCache[dataUrl];
    }

    for (const entry of state.plan) {
      const srcPage = state.scratchDoc.getPage(entry.pageIndex);
      const [copied] = await outDoc.copyPages(state.scratchDoc, [entry.pageIndex]);
      outDoc.addPage(copied);
      const { height: ph } = srcPage.getSize();

      const edits = state.existingTextEdits[entry.id] || {};
      const discoveredText = state.existingTextItems[entry.id] || [];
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
      }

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
          const raster = rasterizeAddedTextAnnot(annot);
          const embedded = await getImage(raster.dataUrl);
          copied.drawImage(embedded, {
            x: annot.x,
            y: ph - annot.y - raster.height,
            width: raster.width,
            height: raster.height,
          });
        }
      }
    }
    return outDoc;
  }

  $("#btn-download-edit").addEventListener("click", async () => {
    const btn = $("#btn-download-edit");
    clearActiveTextEditor(true);
    btn.disabled = true;
    const origText = btn.textContent;
    btn.textContent = "Building PDF…";
    try {
      const outDoc = await buildOutputDoc();
      const bytes = await outDoc.save();
      downloadBytes(bytes, state.fileName.replace(/\.pdf$/i, "") + "-edited.pdf");
      announceDownload("edit");
    } catch (err) {
      console.error(err);
      showToast("Couldn't build the PDF — please try again.");
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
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
  let files = [];
  const list = $("#merge-file-list");
  const dropzone = $("#merge-dropzone");
  const downloadBtn = $("#btn-merge-download");
  const clearBtn = $("#btn-merge-clear");

  function render() {
    list.innerHTML = "";
    files.forEach((entry, idx) => {
      const li = document.createElement("li");
      li.draggable = true;
      li.dataset.id = entry.id;
      li.innerHTML = `
        <span class="drag-handle" title="Drag to reorder">⠿</span>
        <span class="file-index">${idx + 1}</span>
        <span class="file-name">${escapeHtml(entry.file.name)}</span>
        <span class="file-meta">${formatBytes(entry.file.size)}</span>
        <button class="remove-btn" type="button" aria-label="Remove file" title="Remove">✕</button>`;
      li.querySelector(".remove-btn").addEventListener("click", () => {
        files = files.filter((f) => f.id !== entry.id);
        render();
      });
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
    if (clearBtn) clearBtn.hidden = files.length === 0;
  }

  function addFiles(newFiles) {
    newFiles.forEach((file) => files.push({ id: uid(), file }));
    render();
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      files = [];
      render();
    });
  }

  downloadBtn.addEventListener("click", async () => {
    downloadBtn.disabled = true;
    const origText = downloadBtn.textContent;
    downloadBtn.textContent = "Merging…";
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
    } finally {
      downloadBtn.disabled = files.length < 2;
      downloadBtn.textContent = origText;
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
  const resetBtn = $("#btn-split-reset");
  const countBadge = $("#split-selection-count");

  function updateSelectionBadge() {
    if (!countBadge || !srcDoc) return;
    countBadge.textContent = `${selected.size} of ${srcDoc.getPageCount()} selected`;
  }

  async function load(file) {
    try {
      const buf = await readFileAsArrayBuffer(file);
      const bytes = new Uint8Array(buf);
      srcDoc = await withErrorToast(PDFDocument.load(bytes, { ignoreEncryption: true }), "split:load");
      const prevDoc = pdfjsDoc;
      pdfjsDoc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      await safeDestroyPdfjsDoc(prevDoc);
      fileName = file.name;
      selected = new Set(srcDoc.getPageIndices());
      dropzone.hidden = true;
      workspace.hidden = false;
      if (resetBtn) resetBtn.hidden = false;
      updateSelectionBadge();
      await renderGrid();
    } catch (_) {}
  }

  async function renderGrid() {
    grid.innerHTML = "";
    const n = srcDoc.getPageCount();
    updateSelectionBadge();
    for (let i = 0; i < n; i++) {
      const card = document.createElement("div");
      card.className = "thumb-card" + (selected.has(i) ? " selected" : "");
      card.innerHTML = `<div class="thumb-check">✓</div><canvas></canvas><div class="thumb-label">Page ${i + 1}</div>`;
      grid.appendChild(card);
      card.addEventListener("click", () => {
        if (selected.has(i)) selected.delete(i); else selected.add(i);
        card.classList.toggle("selected");
        updateSelectionBadge();
      });
      const page = await pdfjsDoc.getPage(i + 1);
      const base = page.getViewport({ scale: 1 });
      const scale = 180 / base.width;
      const canvas = card.querySelector("canvas");
      await renderPdfPageHiDPI(page, canvas, scale);
    }
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      $("#split-file-input").click();
    });
  }

  $("#split-select-all").addEventListener("click", () => {
    if (!srcDoc) return;
    selected = new Set(srcDoc.getPageIndices());
    $$(".thumb-card", grid).forEach((c) => c.classList.add("selected"));
    updateSelectionBadge();
  });
  $("#split-select-none").addEventListener("click", () => {
    selected = new Set();
    $$(".thumb-card", grid).forEach((c) => c.classList.remove("selected"));
    updateSelectionBadge();
  });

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
      await new Promise((r) => setTimeout(r, 350));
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
  const resetBtn = $("#btn-fill-reset");

  async function load(file) {
    try {
      const buf = await readFileAsArrayBuffer(file);
      const bytes = new Uint8Array(buf);
      srcDoc = await withErrorToast(PDFDocument.load(bytes, { ignoreEncryption: true }), "fill:load");
      const prevDoc = pdfjsDoc;
      pdfjsDoc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      await safeDestroyPdfjsDoc(prevDoc);
      fileName = file.name;
      form = srcDoc.getForm();
      const fields = form.getFields();
      dropzone.hidden = true;
      if (resetBtn) resetBtn.hidden = false;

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

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      $("#fill-file-input").click();
    });
  }

  function renderFieldInputs(fields) {
    fieldsList.innerHTML = "";
    fields.forEach((field) => {
      const row = document.createElement("div");
      const rawName = field.getName();
      const safeName = escapeHtml(rawName);
      const type = field.constructor.name;
      const fieldId = "f_" + uid();
      if (type === "PDFCheckBox") {
        row.className = "field-row checkbox-field";
        row.innerHTML = `<input type="checkbox" id="${fieldId}" /> <label for="${fieldId}">${safeName}</label>`;
        const input = row.querySelector("input");
        try { input.checked = field.isChecked(); } catch (_) {}
        input.addEventListener("change", () => {
          try { input.checked ? field.check() : field.uncheck(); } catch (_) {}
        });
      } else if (type === "PDFDropdown" || type === "PDFOptionList") {
        row.className = "field-row";
        const options = field.getOptions() || [];
        row.innerHTML = `<label for="${fieldId}">${safeName}</label><select id="${fieldId}">${options.map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("")}</select>`;
        const select = row.querySelector("select");
        try {
          const cur = field.getSelected();
          if (cur && cur[0]) select.value = cur[0];
        } catch (_) {}
        select.addEventListener("change", () => {
          try { field.select(select.value); } catch (_) {}
        });
      } else if (type === "PDFRadioGroup") {
        row.className = "field-row";
        const options = field.getOptions() || [];
        row.innerHTML = `<label for="${fieldId}">${safeName}</label><select id="${fieldId}"><option value="">—</option>${options.map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("")}</select>`;
        const select = row.querySelector("select");
        try {
          const cur = field.getSelected();
          if (cur) select.value = cur;
        } catch (_) {}
        select.addEventListener("change", () => {
          try { if (select.value) field.select(select.value); } catch (_) {}
        });
      } else {
        row.className = "field-row";
        row.innerHTML = `<label for="${fieldId}">${safeName}</label><input type="text" id="${fieldId}" />`;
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
      const canvas = document.createElement("canvas");
      const wrap = document.createElement("div");
      wrap.className = "page-wrap";
      wrap.appendChild(canvas);
      pageScrollEl.appendChild(wrap);
      await renderPdfPageHiDPI(page, canvas, 1.05);
    }
  }

  $("#btn-fill-download").addEventListener("click", async () => {
    try {
      const unflattenedBytes = await srcDoc.save();
      let finalBytes = unflattenedBytes;
      if ($("#fill-flatten").checked) {
        const tempDoc = await PDFDocument.load(unflattenedBytes, { ignoreEncryption: true });
        tempDoc.getForm().flatten();
        finalBytes = await tempDoc.save();
      }
      downloadBytes(finalBytes, fileName.replace(/\.pdf$/i, "") + "-filled.pdf");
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
  const resetBtn = $("#btn-compress-reset");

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
      const prevDoc = pdfjsDoc;
      pdfjsDoc = await withErrorToast(pdfjsLib.getDocument({ data: sourceBytes.slice() }).promise, "compress:load");
      await safeDestroyPdfjsDoc(prevDoc);
      fileName = file.name;
      originalSize = file.size;
      resultBytes = null;
      resultMode = "native";
      dropzone.hidden = true;
      workspace.hidden = false;
      if (resetBtn) resetBtn.hidden = false;
      resultBox.hidden = true;
      const fnEl = $("#compress-filename");
      if (fnEl) fnEl.textContent = fileName;
      const badgeEl = $("#compress-orig-badge");
      if (badgeEl) badgeEl.textContent = formatBytes(originalSize);
      resultNote.textContent = "Inspecting the PDF…";
      const info = await inspectPdf();
      resultMode = info.scanOnly ? "scan" : "native";
      resultNote.textContent = info.scanOnly
        ? "Scanned/image-only PDF detected. Compression can reduce image size depending on the level you choose."
        : "Native text/vector content detected. We will preserve it and optimize the PDF structure instead of rasterizing the pages.";
    } catch (_) {}
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      $("#compress-file-input").click();
    });
  }

  function selectedQuality() {
    const val = $$('input[name="cq"]').find((r) => r.checked).value;
    return QUALITY[val];
  }

  async function compressNativePdf() {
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
      const candidate = resultMode === "scan"
        ? await compressScannedPdf()
        : await compressNativePdf();

      if (candidate.byteLength < sourceBytes.byteLength) {
        resultBytes = candidate;
        resultNote.textContent = resultMode === "scan"
          ? "Compressed as an image-only PDF."
          : "Optimized structure without rasterizing native text or vector graphics.";
      } else {
        resultBytes = sourceBytes.slice();
        resultNote.textContent = "This PDF is already efficiently encoded. Original bytes are preserved so quality is never degraded.";
      }

      $("#compress-before").textContent = formatBytes(originalSize);
      $("#compress-after").textContent = formatBytes(resultBytes.byteLength);
      const savedPct = Math.max(0, Math.round((1 - resultBytes.byteLength / originalSize) * 100));
      const savingsBadge = $("#compress-savings");
      if (savingsBadge) {
        savingsBadge.textContent = savedPct > 0 ? `Saved ${savedPct}%` : "Already optimal";
      }
      resultBox.hidden = false;
    } catch (err) {
      console.error(err);
      showToast("Couldn't compress that PDF.");
    } finally {
      btn.disabled = false;
      btn.textContent = "Compress PDF";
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