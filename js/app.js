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
const fontAssets=window.EDIT_FONT_ASSETS||{};
const localFonts=new Map();
function fontBytes(name){
  if(!localFonts.has(name))localFonts.set(name,(async()=>{
    if(fontAssets[name])return Uint8Array.from(atob(fontAssets[name]),c=>c.charCodeAt(0));
    const res=await fetch("fonts/"+name+".ttf");
    if(!res.ok)throw Error("Cannot load "+name);
    return new Uint8Array(await res.arrayBuffer());
  })());
  return localFonts.get(name);
}
const openSansReady=Promise.all(["Regular","Medium","SemiBold","Bold"].map(async (variant,i)=>{
  const face=new FontFace("EditorOpenSans",await fontBytes("OpenSans-"+variant),{weight:String(400+i*100)});
  document.fonts.add(await face.load());
})).catch(console.warn);
const FONT_REGISTRY = {
  opensans:{label:"Open Sans",family:"EditorOpenSans, Arial, sans-serif",category:"sans"},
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
  const blob = new Blob([bytes], { type: /\.docx$/i.test(filename) ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "application/pdf" });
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
  const rotation=extraRenderOpts.rotation ?? pdfjsPage.rotate;
  const cssViewport = pdfjsPage.getViewport({ scale: cssScale, rotation });
  const hiViewport = pdfjsPage.getViewport({ scale: cssScale * dpr, rotation });
  canvas.width = Math.max(1, Math.floor(hiViewport.width));
  canvas.height = Math.max(1, Math.floor(hiViewport.height));
  canvas.style.width = Math.floor(cssViewport.width) + "px";
  canvas.style.height = Math.floor(cssViewport.height) + "px";
  const ctx = canvas.getContext("2d", extraRenderOpts.contextAlpha === false ? { alpha: false } : undefined);
  await pdfjsPage.render({
    canvasContext: ctx,
    viewport: hiViewport,
    annotationMode: extraRenderOpts.annotationMode ?? pdfjsLib.AnnotationMode.ENABLE,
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
    const files = Array.from(e.dataTransfer.files).filter((f) => (inputEl.accept.includes(".docx") && /\.docx$/i.test(f.name)) || f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    if (files.length) onFiles(files);
    else showToast("Unsupported file type.");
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
const TOOLS = ["edit", "merge", "split", "fill", "compress", "convert"];

function currentToolFromHash() {
  const h = location.hash.replace(/^#\/?/, "");
  return TOOLS.includes(h) ? h : "";
}

let route = "";
const leaveMessage = "Leave the editor? Changes you haven’t downloaded will be lost.";
window.addEventListener("beforeunload", e => {
  if (EditTool.dirty()) { e.preventDefault(); e.returnValue = ""; }
});
function renderRoute() {
  const tool = currentToolFromHash();
  if (route === "edit" && tool !== route) {
    if (EditTool.dirty() && !confirm(leaveMessage)) {
      history.replaceState(null, "", "#/edit");
      return;
    }
    EditTool.reset();
  }
  route = tool;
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

  const initial = JSON.stringify(state);
  let saved = "", loading = false;
  function dirty() {
    return !!state.scratchDoc && (saved !== snapshotState());
  }
  function reset() {
    renderToken++;
    safeDestroyPdfjsDoc(state.scratchPdfjsDoc);
    Object.assign(state, JSON.parse(initial));
    visiblePageCanvases.clear();
    pageScroll.replaceChildren();
    thumbList.replaceChildren();
    shell.hidden = contextPanel.hidden = true;
    dropzone.hidden = false;
    dropzone.style.display = "";
    $$(".rail-btn[data-tool-mode]").forEach(b => b.classList.toggle("active", b.dataset.toolMode === "select"));
  }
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

  // Keep the PDF stationary between the first and second click, including
  // when the available width is too small for all the formatting controls.
  const toolbarSlot = document.createElement("div");
  toolbarSlot.className = "editor-format-slot";
  const hint = document.createElement("span");
  hint.textContent = "Replacing or covering content flattens the original page background on download. Review covered areas before sharing.";
  contextPanel.before(toolbarSlot);
  toolbarSlot.append(contextPanel, hint);
  const toolbarStyles = document.createElement("style");
  toolbarStyles.textContent = `
    #page-scroll .page-overlay:not(.mode-select) .annot {pointer-events:none;}
    .editor-format-slot { flex:0 0 3.65rem; min-width:0; min-height:0; overflow:hidden; }
    .editor-format-slot > span { display:flex; align-items:center; height:100%; padding:0 1rem;
      font-size:.82rem; color:var(--ink-soft); background:var(--paper-raised); border-bottom:1px solid var(--line); }
    .editor-format-slot .context-panel:not([hidden]) + span { display:none; }
    .editor-format-slot .context-panel { height:100%; flex-wrap:nowrap; overflow:auto;
      scrollbar-width:thin; padding-block:.25rem; white-space:nowrap; }
    .editor-format-slot .context-panel > * { flex:none; }
    .editor-format-slot select { max-width:min(22rem,48vw); }
  `;
  document.head.append(toolbarStyles);

  // Preserve the source coordinate system for text, covers, signatures and images.
  // A quarter turn changes presentation only. History stores the angle in plan.
  async function bakePage(sourcePage) {
    const {width,height}=sourcePage.getSize();
    const page=state.scratchDoc.addPage([width,height]);
    if(sourcePage.node.Contents()) page.drawPage(await state.scratchDoc.embedPage(sourcePage));
    return state.scratchDoc.getPageCount()-1;
  }
  function localDelta(entry,x,y) {
    switch(entry.turn){
      case 90:return [y,-x];
      case 180:return [-x,-y];
      case 270:return [-y,x];
      default:return [x,y];
    }
  }
  function localPoint(entry,overlay,e) {
    const r=overlay.getBoundingClientRect();
    const x=e.clientX-([90,180].includes(entry.turn)?r.right:r.left);
    const y=e.clientY-([180,270].includes(entry.turn)?r.bottom:r.top);
    const [u,v]=localDelta(entry,x,y);return [u,overlay.flow?overlay.flow.inverse(v/state.scale)*state.scale:v];
  }
  async function refreshScratchPreview() {
    const bytes = await state.scratchDoc.save();
    const prevDoc = state.scratchPdfjsDoc;
    state.scratchPdfjsDoc = await pdfjsLib.getDocument({ isEvalSupported:false, fontExtraProperties:true, data: bytes }).promise;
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
      const idx = await bakePage(p);
      const entryId = uid();
      state.plan.push({ id: entryId, pageIndex: idx, turn: ((angle%360)+360)%360 });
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
    if (loading || (dirty() && !confirm(leaveMessage))) return;
    loading = true;
    try {
      await withErrorToast(addSourceFile(file, { asNewDocument: true }), "edit:load");
      if (currentToolFromHash() !== "edit") { reset(); return; }
      saved = snapshotState();
      pageScroll.scrollTop = 0;
      dropzone.hidden = true;
      dropzone.style.display = "none";
      shell.hidden = false;
      contextPanel.hidden = true;
      $("#editor-filename").textContent = state.fileName;
      updateUndoRedoButtons();
      renderAll();
    } catch (_) {} finally { loading = false; }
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
    const base = pdfjsPage.getViewport({ scale: 1, rotation:entry.turn });
    const scale = targetWidth / base.width;
    await renderPdfPageHiDPI(pdfjsPage, canvas, scale,{rotation:entry.turn});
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
    if (/open\s*sans/.test(combined)) return "opensans";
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
    await openSansReady;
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
      const cy = it.y + it.fontSize*.48;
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
      fontSize: Math.round((bestItem.fontSize || 11)*1000)/1000, weight:bestItem.weight,
      snap: Math.abs(py-(bestItem.y+bestItem.fontSize*.48))<=bestItem.fontSize*.85 &&
        px>=bestItem.x-20 && px<=bestItem.x+bestItem.w+Math.max(28,bestItem.fontSize*3)
        ? pageDispSize(entry).height-bestItem.baselineY-bestItem.fontSize : undefined,
      isBold: Boolean(bestItem.isBold), isItalic: !!bestItem.isItalic,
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
      body.contentEditable = "plaintext-only";
      body.spellcheck = false;
      if(annot.anchorRight)body.style.textAlign="right";
      body.dataset.placeholder = "Type here…";
      body.style.fontSize = annot.fontSize * state.scale + "px";
      body.style.color = annot.color || "#1c2026";
      const fontDef = FONT_REGISTRY[annot.fontKey] || FONT_REGISTRY.inter;
      body.style.fontFamily = fontDef.family;
      body.style.fontStyle = annot.isItalic ? "italic" : "normal";
      alignBody(body,annot);
      body.textContent = annot.text || "";

      // Grow right-aligned runs into clear space before adding rows.
      function fitRight(){
        if(!annot.anchorRight)return;
        const ctx=document.createElement("canvas").getContext("2d");
        const style=getComputedStyle(body);
        ctx.font=style.fontStyle+" "+style.fontWeight+" "+style.fontSize+" "+style.fontFamily;
        const width=annot.text.split("\n").reduce((w,line)=>Math.max(w,ctx.measureText(line).width/state.scale+2),0);
        annot.w=Math.min(annot.anchorRight-annot.limitLeft,Math.max(annot.sourceWidth,width));
        annot.x=annot.anchorRight-annot.w;
        el.style.left=annot.x*state.scale+"px";el.style.width=annot.w*state.scale+"px";
      }
      let typedYet = false;
      body.addEventListener("input", () => {
        if (!typedYet) { pushHistory(); typedYet = true; }
        promote(annot);
        annot.text = body.innerText.replace(/\r/g, "").replace(/\n\n$/, "\n");
        fitRight();refreshFlow(entry,el.parentNode);
      });
      body.addEventListener("focus", () => {
        typedYet = false;
        selectAnnot(entry, annot, el);
      });
      body.addEventListener("click", (e) => e.stopPropagation());
      body.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();body.blur();return;}
        if (e.key === "Escape") {
          clearActiveTextEditor();
          body.blur();
          el.classList.remove("selected");
          state.selectedAnnotId = null;
          contextPanel.hidden = true;
        }
      });
      el.appendChild(body);
      const grip=document.createElement("button");
      if(annot.y*state.scale<28)grip.style.top="100%";
      grip.type="button";grip.className="move-grip";grip.title="Drag to move text";grip.textContent="✥ Move";
      el.append(grip);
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
      promote(annot);
      state.annotations[entry.id] = state.annotations[entry.id].filter((a) => a.id !== annot.id);
      if (state.selectedAnnotId === annot.id) state.selectedAnnotId = null;
      const overlay=el.parentNode;el.remove();refreshFlow(entry,overlay);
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

  // Formatting buttons must not steal focus from an active text selection.
  contextPanel.addEventListener("mousedown", event => {
    if (event.target.closest("#ctx-bold, #ctx-italic, #ctx-ai-match") &&
        pageScroll.contains(document.activeElement) &&
        document.activeElement.matches(".annot-text-body")) event.preventDefault();
  });

  function selectAnnot(entry, annot, el) {
    if(state.activeTextEdit && state.activeTextEdit.a!==annot)clearActiveTextEditor();
    if (state.selectedAnnotId === annot.id && el.classList.contains("selected") &&
        !contextPanel.hidden && contextPanel.dataset.owner === annot.id) return;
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
      "Sans: Humanist": ["opensans","lato", "firasans"],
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
    contextPanel.dataset.owner = annot.id;
    contextPanel.hidden = false;
    if (annot.type === "whiteout") {
      contextPanel.innerHTML = `<span class="context-copy">Cover the entire sensitive area. Content beneath the cover becomes a flat image at download.</span>`;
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
      <label>Size <input type="number" id="ctx-size" min="4" max="96" step="0.1" /></label>
      <button type="button" class="btn btn-sm ${annot.isBold ? "btn-primary" : "btn-ghost"}" id="ctx-bold" title="Toggle Bold"><strong>B</strong></button>
      <button type="button" id="ctx-italic" aria-label="Italic" aria-pressed="${!!annot.isItalic}" class="btn btn-sm btn-ghost"><i>I</i></button>
      <label>Color <input type="color" id="ctx-color" /></label>
      <button type="button" class="btn btn-ghost btn-sm" id="ctx-ai-match" title="Auto-detect font, size & color from nearby PDF text">Match text</button>
      <button type="button" id="ctx-separate" class="btn btn-sm btn-ghost" title="Move highlighted words to a separate text box">Split selection</button>
      <label title="Wrap and insert space across this page"><input type="checkbox" id="ctx-space" ${annot.space===false?"":"checked"}> Auto space</label>
    `;
    $("#ctx-font").value = annot.fontKey in FONT_REGISTRY ? annot.fontKey : "inter";
    $("#ctx-size").value = annot.fontSize;
    $("#ctx-color").value = annot.color || "#1c2026";

    const split=$("#ctx-separate");
    split.onmousedown=e=>e.preventDefault();
    split.onclick=()=>{
      const sel=window.getSelection(),node=pageScroll.querySelector('[data-id="'+annot.id+'"]');
      const body=node.querySelector(".annot-text-body");
      if(!sel.rangeCount||sel.isCollapsed||!body.contains(sel.anchorNode)||!body.contains(sel.focusNode)||sel.toString()===annot.text){
        showToast("Highlight part of the text first. Use Move for the whole box.");return;
      }
      const range=sel.getRangeAt(0),value=sel.toString(),before=range.cloneRange();
      before.selectNodeContents(body);before.setEnd(range.startContainer,range.startOffset);
      const start=before.toString().length;
      if(annot.text.slice(start,start+value.length)!==value){showToast("Select words on one line.");return;}
      pushHistory();promote(annot);
      const overlay=node.parentNode,{width,height}=pageDispSize(activeEntry);
      const x=Math.min(annot.x,width-24);
      const part={...annot,id:uid(),text:value,x,y:Math.min(height-annot.fontSize*1.3,annot.y+annot.fontSize*1.5),
        w:Math.min(width-x,Math.max(30,range.getBoundingClientRect().width/state.scale+4))};
      const left=annot.text.slice(0,start),right=annot.text.slice(start+value.length);
      annot.text=left+(left.endsWith(" ")&&right.startsWith(" ")?right.slice(1):right);
      body.textContent=annot.text;
      state.annotations[activeEntry.id].push(part);
      const el=renderAnnotEl(activeEntry,part);
      overlay.append(el);refreshFlow(activeEntry,overlay);
      selectAnnot(activeEntry,part,el);
      showToast("Drag Move to place the selected words.");
    };
    $("#ctx-space").onchange=e=>{pushHistory();promote(annot);annot.space=e.target.checked;refreshFlow(activeEntry,pageScroll.querySelector('[data-id="'+annot.id+'"]').parentNode);};
    const updateLiveStyle = () => {
      promote(annot);
      const activeBody = pageScroll.querySelector(`[data-id="${annot.id}"] .annot-text-body`);
      if (activeBody) {
        const fontDef = FONT_REGISTRY[annot.fontKey] || FONT_REGISTRY.inter;
        activeBody.style.fontFamily = fontDef.family;
        activeBody.style.fontStyle = annot.isItalic ? "italic" : "normal";
        alignBody(activeBody,annot);
        activeBody.style.fontSize = annot.fontSize * state.scale + "px";
        activeBody.style.color = annot.color;refreshFlow(activeEntry,activeBody.closest(".page-overlay"));
      }
    };

    $("#ctx-font").addEventListener("change", (e) => {
      pushHistory();
      annot.fontKey = e.target.value;
      if (annot.fontKey === "helvBold") annot.isBold = true;
      updateLiveStyle();
    });
    $("#ctx-size").addEventListener("input", (e) => {
      annot.fontSize = Math.min(96, Math.max(4, Number(e.target.value) || 14));
      updateLiveStyle();
    });
    $("#ctx-size").addEventListener("change", () => pushHistory());
    $("#ctx-italic").onclick = e => {
      pushHistory();
      annot.isItalic = !annot.isItalic;
      e.currentTarget.setAttribute("aria-pressed", annot.isItalic);
      updateLiveStyle();
    };
    $("#ctx-bold").addEventListener("click", () => {
      pushHistory();
      annot.isBold = !annot.isBold;
      annot.weight=annot.isBold?700:400;
      if(!annot.isBold && annot.fontKey==="helvBold")annot.fontKey="helv";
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
      annot.weight=detected.weight;
      if(detected.snap!==undefined){
        annot.y=detected.snap;
        const node=pageScroll.querySelector('[data-id="'+annot.id+'"]');
        if(node)node.style.top=(annot.y*state.scale)+"px";
      }
      annot.isBold = detected.isBold; annot.isItalic = detected.isItalic;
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
      if(textBody)return;
      if(e.target.closest(".move-grip"))e.preventDefault();

      dragging = true;
      moved = false;
      pointerId = e.pointerId;
      startX = e.clientX; startY = e.clientY;
      origX = annot.x; origY = annot.y;
      el.setPointerCapture(pointerId);
      e.stopPropagation();
    });
    el.addEventListener("pointermove", (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const [dx,dy]=localDelta(entry,(e.clientX-startX)/state.scale,(e.clientY-startY)/state.scale);
      if (!moved && Math.hypot(dx, dy) > 2.5) {
        pushHistory();
        moved = true;
        try { el.setPointerCapture(pointerId); } catch (_) {}
      }
      if (!moved) return;
      promote(annot);
      if(annot.anchorRight)el.querySelector(".annot-text-body").style.textAlign="left";
      delete annot.anchorRight;
      const {width,height}=pageDispSize(entry);
      annot.x=Math.max(0,Math.min(width-annot.w,origX+dx));
      annot.y=Math.max(0,Math.min(height-(annot.fontSize*1.28||annot.h),origY+dy));
      el.style.left = annot.x * state.scale + "px";
      el.style.top = annot.y * state.scale + "px";
      const grip=el.querySelector(".move-grip");
      if(grip)grip.style.top=annot.y*state.scale<28?"100%":"";
      refreshFlow(entry,el.parentNode);
    });
    el.addEventListener("lostpointercapture", (e) => {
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
      const [dw,dh]=localDelta(entry,(e.clientX-startX)/state.scale,(e.clientY-startY)/state.scale);
      if (!moved && Math.hypot(dw, dh) > 1) {
        pushHistory();
        moved = true;
      }
      if (!moved) return;
      promote(annot);if(annot.anchorRight)el.querySelector(".annot-text-body").style.textAlign="left";delete annot.anchorRight;annot.w = Math.min(pageDispSize(entry).width-annot.x,Math.max(12, origW + dw));
      el.style.width = annot.w * state.scale + "px";
      if (annot.type === "image" || annot.type === "whiteout") {
        annot.h = Math.max(20, origH + dh);
        el.style.height = annot.h * state.scale + "px";
      } else {
        annot.h = el.offsetHeight / state.scale;refreshFlow(entry,el.parentNode);
      }
      e.stopPropagation();
    });
    handle.addEventListener("pointerup", () => { resizing = false; });
  }

  function detectBoldFromFontMetadata(familyEvidence, parsedFont, pdfStyle) {
    if (/bold|black|heavy|demi|semibold|extrabold|-b\b|_b\b/i.test(familyEvidence)) {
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
    // Repair broken ToUnicode tables only when the rendered glyph supplies
    // independent evidence. Two separately drawn letters must stay two.
    const repairs=new Map();
    if(content.items.some(t=>/([A-Za-z])\1/.test(t.str||""))){
      const ops=await page.getOperatorList(),stack=[];
      let font;
      for(let i=0;i<ops.fnArray.length;i++){
        const op=ops.fnArray[i],args=ops.argsArray[i];
        if(op===pdfjsLib.OPS.save)stack.push(font);
        if(op===pdfjsLib.OPS.restore)font=stack.pop();
        if(op===pdfjsLib.OPS.setFont)font=args[0];
        if(op!==pdfjsLib.OPS.showText||!font)continue;
        if(!repairs.has(font))repairs.set(font,new Map());
        const map=repairs.get(font);
        for(const g of args[0]){
          if(!g?.unicode)continue;
          const c=g.unicode[0];
          if(!/[a-zA-Z]/.test(c))continue;
          const single=g.fontChar===c || (c==="t" && g.width>0 && g.width<=410);
          if(g.unicode===c+c && single && map.get(c)!==false)map.set(c,true);
          else map.set(c,false);
        }
      }
    }

    for (let i = 0; i < content.items.length; i++) {
      const item = content.items[i];
      const text = (item.str||"").replace(/([a-zA-Z])\1/g,(pair,c)=>
        repairs.get(item.fontName)?.get(c)===true?c:pair);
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
      const medium=/medium/i.test(familyEvidence);
      const isBold = !medium && detectBoldFromFontMetadata(familyEvidence, parsedFont, pdfStyle);
      const weight=medium?500:/semi[- ]?bold|demi/i.test(familyEvidence)?600:isBold?700:400;
      const isItalic = pdfFont?.italic || Math.abs(parsedFont?.italicAngle || 0) > 0 || /italic|oblique|boldit\b|[-,]it(?:mt)?\b/i.test(familyEvidence) || Boolean(parsedFont?.head?.macStyle && (parsedFont.head.macStyle & 2));
      const fontKey = inferFontKey(familyEvidence, parsedFont);

      rawItems.push({
        id: "txt-" + i,
        text,
        x, y, w, h,
        fontSize: fs, weight, nativeEdit:/EMP-/i.test(familyEvidence), typeface:pdfFont?.name || item.fontName,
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

    const merged = [],seen=new Map();
    for (const cur of rawItems) {
      // Exact overprints only. Never collapse repeated letters by spelling.
      const key=cur.text+"|"+Math.round(cur.baselineY);
      const copies=seen.get(key)||[];
      if(copies.some(r=>Math.abs(r.x-cur.x)<.55&&Math.abs(r.w-cur.w)<.55&&Math.abs(r.baselineY-cur.baselineY)<.55))continue;
      copies.push(cur);seen.set(key,copies);
      const prev = merged[merged.length - 1];
      if (prev) {
        const sameBaseline = Math.abs(prev.baselineY - cur.baselineY) <= Math.max(1.8, prev.fontSize * 0.28);
        const sameSize = Math.abs(prev.fontSize - cur.fontSize) <= Math.max(0.4, prev.fontSize * 0.1);
        const sameFont = (prev.fontName && cur.fontName && prev.fontName === cur.fontName) ||
                         (prev.fontKey === cur.fontKey && prev.isBold === cur.isBold && prev.isItalic === cur.isItalic);
        const gap = cur.x - (prev.x + prev.w);
        const maxWordGap = Math.max(4.0, prev.fontSize * 0.45);
        if ((prev.typeface===cur.typeface || gap<0.5) && prev.nativeEdit === cur.nativeEdit && prev.weight===cur.weight && sameBaseline && sameSize && sameFont && gap >= -3 && gap <= maxWordGap) {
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

    // Put the newest visible run in control of its hit area.
    for(let i=merged.length-1;i>0;i--){
      const run=merged[i];
      if(!run.nativeEdit) continue;
      for(let j=i-1;j>=0;j--){
        if(Math.abs(merged[j].x-run.x)<0.7 && Math.abs(merged[j].baselineY-run.baselineY)<0.7){
          merged.splice(j,1);i--;
        }
      }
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

  // A selection is a preview until its first mutation.
  function clearActiveTextEditor(){
    const p=state.activeTextEdit;
    if(!p)return;
    state.activeTextEdit=null;
    p.el.remove();
    p.cover.replaceWith(p.hit);
    if(state.selectedAnnotId===p.a.id){state.selectedAnnotId=null;contextPanel.hidden=true;}
  }
  function promote(a){
    const p=state.activeTextEdit;
    if(!p||p.a!==a)return;
    state.annotations[p.entry.id].push(a);
    state.existingTextEdits[p.entry.id][p.item.id]=p.edit;
    state.activeTextEdit=null;
  }
  function makeCover(edit){
    const node=document.createElement("div");
    node.className="existing-text-live-mask";
    const m=edit.mask,s=state.scale;
    Object.assign(node.style,{left:m.x*s+"px",top:m.y*s+"px",width:m.w*s+"px",height:m.h*s+"px",background:edit.bgColor,zIndex:2});
    return node;
  }
  async function beginExistingTextEdit(entry,item,hit,overlay){
    clearActiveTextEditor();
    const bgColor=await sampleBackgroundColor(entry,item.x,item.y,item.w,item.h);
    const color=await sampleTextColor(entry,item,bgColor);
    if(!hit.isConnected)return;
    const {width,height}=pageDispSize(entry);
    const {x,fontSize,weight,fontKey,isBold,isItalic,baselineY}=item;
    const row=state.existingTextItems[entry.id].filter(t=>t!==item&&Math.abs(t.baselineY-baselineY)<fontSize*.45);
    const end=Math.min(width,...row.filter(t=>t.x>=x+item.w-1.5).map(t=>t.x-1));
    const mask={x:Math.max(0,x-1),y:Math.max(0,item.y-1),w:item.w+2,h:item.h+1.6};
    const edit={mask,bgColor};
    const a={id:uid(),type:"text",x,y:height-baselineY-fontSize,w:Math.min(width-x,Math.max(item.w,Math.min(end-x,Math.max(70,item.w*1.15)))),
      fontSize,weight,fontKey,isBold,isItalic,baselineY,sourceWidth:item.w,text:item.text,color,background:bgColor};
    if(x>width*.60 && x+item.w>width*.85 && end===width){
      const canvas=visiblePageCanvases.get(entry.id);
      const factor=canvas.width/width;
      const start=Math.max(0,Math.floor((x-150)*factor));
      const span=Math.floor((x-2)*factor)-start;
      if(span>0){
        const pixels=canvas.getContext("2d").getImageData(start,Math.floor(item.y*factor),span,Math.ceil(item.h*factor)).data;
        const base=[1,3,5].map(i=>parseInt(bgColor.slice(i,i+2),16));
        let edge=0;
        for(let i=0;i<pixels.length;i+=4){
          if(base.some((n,k)=>Math.abs(n-pixels[i+k])>32))edge=Math.max(edge,(i/4)%span+1);
        }
        const limit=(start+edge)/factor+4;
        if(limit<x-5){
          a.anchorRight=x+item.w;a.limitLeft=limit;a.x=a.anchorRight-a.w;
        }
      }
    }
    const cover=makeCover(edit),el=renderAnnotEl(entry,a);

    hit.replaceWith(cover);
    overlay.append(el);
    state.activeTextEdit={entry,item,hit,cover,el,a,edit};
    refreshFlow(entry,overlay);
    const body=el.querySelector(".annot-text-body");
    body.focus({preventScroll:true});
    window.getSelection().selectAllChildren(body);
  }

  // Use browser line boundaries for the PDF too, including explicit breaks.
  function linesFor(a){
    const box=document.createElement("div");
    box.className="annot-text-body";
    Object.assign(box.style,{position:"fixed",left:"-20000px",top:"0",visibility:"hidden",width:a.w*state.scale+"px",
      fontSize:a.fontSize*state.scale+"px",fontFamily:(FONT_REGISTRY[a.fontKey]||FONT_REGISTRY.inter).family,
      fontWeight:String(textWeight(a)),fontStyle:a.isItalic?"italic":"normal"});
    document.body.append(box);
    const range=document.createRange(),lines=[];
    for(const paragraph of a.text.split("\n")){
      box.textContent=paragraph;
      let start=0,i=0,top;
      for(const ch of paragraph){
        range.setStart(box.firstChild,i);
        range.setEnd(box.firstChild,i+ch.length);
        const y=range.getBoundingClientRect().top;
        if(top!=null&&y>top+a.fontSize*state.scale*.6){lines.push(paragraph.slice(start,i));start=i;}
        top=y;i+=ch.length;
      }
      lines.push(paragraph.slice(start));
    }
    box.remove();
    return lines;
  }
  function pageFlow(entry){
    const cuts=[],lines=new Map(),{height}=pageDispSize(entry);
    for(const a of state.annotations[entry.id]||[]){
      if(a.type!=="text")continue;
      const rows=linesFor(a);
      lines.set(a.id,rows);
      if(rows.length<2||a.space===false)continue;
      const baseline=a.y+a.fontSize;
      let y=Math.min(height,baseline+.26*a.fontSize);
      for(const t of state.existingTextItems[entry.id]||[]){
        const next=height-t.baselineY;
        if(next>baseline+.6*a.fontSize)y=Math.min(y,Math.max(baseline+.04*a.fontSize,next-.81*t.fontSize));
      }
      const extra=(rows.length-1)*1.25*a.fontSize;
      const same=cuts.find(c=>Math.abs(c.y-y)<2);
      if(same)same.extra=Math.max(same.extra,extra);
      else cuts.push({y,extra,color:a.background||"#ffffff"});
    }
    cuts.sort((a,b)=>a.y-b.y);
    const shift=y=>cuts.reduce((n,c)=>n+(y>=c.y?c.extra:0),0);
    return {cuts,lines,shift,total:shift(height),inverse(y){
      for(const c of cuts)if(y>=c.y)y=Math.max(c.y,y-c.extra);return y;
    }};
  }
  function insertRows(src,flow,s){
    const out=document.createElement("canvas");
    out.width=src.width;out.height=src.height+Math.ceil(flow.total*s);
    const ctx=out.getContext("2d");
    let prev=0,sum=0;
    for(const c of flow.cuts){
      const end=Math.min(src.height,Math.round(c.y*s)),offset=Math.round(sum*s);
      if(end>prev)ctx.drawImage(src,0,prev,src.width,end-prev,0,prev+offset,src.width,end-prev);
      sum+=c.extra;
      ctx.fillStyle=c.color;
      ctx.fillRect(0,end+offset,src.width,Math.ceil(sum*s)-offset);
      prev=end;
    }
    if(prev<src.height)ctx.drawImage(src,0,prev,src.width,src.height-prev,0,prev+Math.round(sum*s),src.width,src.height-prev);
    return out;
  }
  function refreshFlow(entry,overlay){
    if(!overlay?.isConnected)return;
    const flow=pageFlow(entry),s=state.scale,layer=overlay.parentNode,wrap=layer.parentNode;
    const src=visiblePageCanvases.get(entry.id);
    const {width,height}=pageDispSize(entry),turn=entry.turn||0;
    for(const child of overlay.children)child.style.translate="0 "+flow.shift(parseFloat(child.style.top)/s+(child.matches(".pdf-text-hit,.existing-text-live-mask,.text-annot")?Math.min(4,child.offsetHeight/s*.4):0))*s+"px";
    overlay.flow=flow;
    const key=JSON.stringify(flow.cuts);
    if(overlay.flowKey===key)return;
    overlay.flowKey=key;
    layer.querySelector(".flow-canvas")?.remove();
    src.style.display=flow.total?"none":"block";
    const w=Math.floor(width*s),h=Math.floor((height+flow.total)*s);
    if(flow.total){
      const canvas=insertRows(src,flow,src.width/width);
      canvas.className="flow-canvas";
      canvas.style.width=w+"px";canvas.style.height=h+"px";
      layer.insertBefore(canvas,overlay);
    }
    layer.style.height=overlay.style.height=h+"px";
    wrap.style.width=(turn%180?h:w)+"px";wrap.style.height=(turn%180?w:h)+"px";
    layer.style.transform="translate("+([90,180].includes(turn)?parseFloat(wrap.style.width):0)+"px,"+
      ([180,270].includes(turn)?parseFloat(wrap.style.height):0)+"px) rotate("+turn+"deg)";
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

  async function renderExistingTextHits(entry, overlay) {
    const items = await discoverTextItems(entry);
    const edits = state.existingTextEdits[entry.id] || {};
    for (const item of items) {
      const edit = edits[item.id];
      if (edit) {
        const patch = makeCover(edit);
        overlay.appendChild(patch);
      } else {
        overlay.appendChild(renderTextHit(entry, item, overlay));
      }
    }
  }

  let renderToken = 0;

  async function renderAll() {
    if (!state.scratchDoc) return;
    clearActiveTextEditor();
    const myToken = ++renderToken;
    visiblePageCanvases.clear();
    state.pageAnalysisCanvases = {};
    state.pageAnalysisScales = {};
    const top = pageScroll.scrollTop, left = pageScroll.scrollLeft;
    const slots = state.plan.map(entry => {
      const slot = document.createElement("div");
      const size = pageDispSize(entry);
      size.height+=pageFlow(entry).total;
      if(entry.turn%180) [size.width,size.height]=[size.height,size.width];
      slot.style.cssText = "flex:none;width:"+Math.floor(size.width*state.scale)+"px;height:"+Math.floor(size.height*state.scale)+"px";
      return slot;
    });
    pageScroll.replaceChildren(...slots);
    pageScroll.scrollTo(left,top);
    let slotIndex = 0;
    const countBadge = $("#editor-page-count");
    if (countBadge) countBadge.textContent = state.plan.length;

    for (const entry of state.plan) {
      if (myToken !== renderToken) return;
      const wrap = document.createElement("div");
      wrap.className = "page-wrap";
      wrap.dataset.entryId = entry.id;
      const layer=document.createElement("div");
      layer.style.cssText="position:absolute;left:0;top:0;transform-origin:0 0";
      const size=pageDispSize(entry);
      const w=Math.floor(size.width*state.scale),h=Math.floor(size.height*state.scale);
      const turn=entry.turn||0;
      wrap.style.width=(turn%180?h:w)+"px";
      wrap.style.height=(turn%180?w:h)+"px";
      layer.style.width=w+"px";layer.style.height=h+"px";
      layer.style.transform="translate("+([90,180].includes(turn)?parseFloat(wrap.style.width):0)+"px,"+
        ([180,270].includes(turn)?parseFloat(wrap.style.height):0)+"px) rotate("+turn+"deg)";
      wrap.append(layer);
      const canvas = document.createElement("canvas");
      layer.appendChild(canvas);
      const overlay = document.createElement("div");
      overlay.className = "page-overlay mode-" + state.toolMode;
      layer.appendChild(overlay);
      slots[slotIndex++].replaceWith(wrap);

      const cssViewport = await renderPageCanvas(entry, canvas);
      visiblePageCanvases.set(entry.id, canvas);
      if (myToken !== renderToken) return;
      overlay.style.width = Math.floor(cssViewport.width) + "px";
      overlay.style.height = Math.floor(cssViewport.height) + "px";

      await renderExistingTextHits(entry, overlay);
      if (myToken !== renderToken) return;
      await renderExistingImageHits(entry, overlay);
      if (myToken !== renderToken) return;

      for (const annot of state.annotations[entry.id] || []) {
        overlay.appendChild(renderAnnotEl(entry, annot));
      }

      refreshFlow(entry,overlay);
      {
        overlay.addEventListener("pointerdown", (e) => {
          if (state.toolMode !== "whiteout" || e.target !== overlay) return;
          startWhiteoutDrag(e, entry, overlay);
        });
      }
      // After dragging out of an editable box, the browser can dispatch
      // click on the common ancestor (the page). Only a press that began
      // on the page itself should dismiss the toolbar or create a new box.
      let beganOnPage = false;
      overlay.addEventListener("pointerdown", e => {
        beganOnPage = e.target === overlay;
      }, true);
      overlay.addEventListener("pointercancel", () => { beganOnPage = false; }, true);
      overlay.addEventListener("click", e => {
        if (e.detail && !beganOnPage) return;
        onOverlayClick(e, entry, overlay);
      });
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

  function rotatePlanEntry(entry,dir){
    clearActiveTextEditor(true);
    pushHistory();
    entry.turn=((entry.turn||0)+(dir==="right"?90:270))%360;
    state.selectedAnnotId=null;
    state.selectedExisting=null;
    contextPanel.hidden=true;
    renderAll();
  }

  function startWhiteoutDrag(e, entry, overlay) {
    const [startX,startY]=localPoint(entry,overlay,e);
    const displayed=y=>y+(overlay.flow?.shift(y/state.scale)||0)*state.scale;
    const preview = document.createElement("div");
    preview.className = "whiteout-preview";
    overlay.appendChild(preview);

    function update(ev) {
      const [curX,curY]=localPoint(entry,overlay,ev);
      const left = Math.min(startX, curX), top = Math.min(startY, curY);
      const w = Math.abs(curX - startX), h = Math.abs(curY - startY);
      preview.style.left = left + "px";
      preview.style.top = top + "px";preview.style.translate="0 "+(displayed(top)-top)+"px";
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
    const [px,py]=localPoint(entry,overlay,e).map(v=>v/state.scale);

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
      if (!overlay.isConnected || state.toolMode !== "text") return;
      const annot = {
        id: uid(),
        type: "text",
        x: px,
        y: detected.snap ?? py, weight:detected.weight,
        w: Math.max(24,Math.min(220,pageDispSize(entry).width-px)),
        h: Math.max(24, detected.fontSize * 1.4),
        text: "",
        fontSize: detected.fontSize,
        color: detected.color,
        fontKey: detected.fontKey,
        isBold: detected.isBold, isItalic: detected.isItalic,
      };
      state.annotations[entry.id].push(annot);
      state.selectedAnnotId = annot.id;
      state.toolMode = "select";
      $$(".rail-btn[data-tool-mode]").forEach((b) => b.classList.toggle("active", b.dataset.toolMode === "select"));
      showToast(`✨ Auto-matched PDF font: ${detected.matchedLabel} (${detected.fontSize}pt${detected.isBold ? ", Bold" : ""})`, 2800);
      setToolMode("select");
      const el = renderAnnotEl(entry, annot);
      overlay.append(el);refreshFlow(entry,overlay);
      selectAnnot(entry,annot,el);
      el.querySelector(".annot-text-body").focus({preventScroll:true});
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
    else if (mode === "whiteout") showToast("Drag over the entire area to remove it from the download.", 2200);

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
      clearActiveTextEditor();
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
        if(state.activeTextEdit)promote(state.activeTextEdit.a);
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

  // Store all coordinates in PDF points. For new text, y is the top of
  // the em box, so the first baseline is one em below the anchor.
  function textWeight(style) {
    if (style.isBold || style.fontKey === "helvBold") return style.weight === 600 ? 600 : 700;
    return style.weight === 500 ? 500 : 400;
  }
  function alignBody(body,annot) {
    const size=annot.fontSize*state.scale;
    body.style.fontWeight=String(textWeight(annot));
    body.style.fontSize=size+"px";
    const test=document.createElement("div");
    const marker=document.createElement("span");
    test.style.cssText=body.style.cssText;
    Object.assign(test.style,{position:"fixed",left:"-5000px",top:"0",lineHeight:"1.25",visibility:"hidden",padding:"0",border:"0"});
    marker.style.cssText="display:inline-block;height:0;width:0;vertical-align:baseline";
    test.append("Hg",marker);
    document.body.append(test);
    body.style.top=(size-marker.getBoundingClientRect().top)+"px";
    test.remove();
  }
  function nativeFonts(doc) {
    const cache=new Map();
    return async function(style,text){
      const weight=textWeight(style);
      const bold=weight>=600,italic=!!style.isItalic;
      const family=style.fontKey||"inter";
      const serif=FONT_REGISTRY[family]?.category==="serif"||family==="times";
      const mono=FONT_REGISTRY[family]?.category==="mono"||family==="courier";
      const standard=serif?["TimesRoman","TimesRomanItalic","TimesRomanBold","TimesRomanBoldItalic"]:
        mono?["Courier","CourierOblique","CourierBold","CourierBoldOblique"]:
        ["Helvetica","HelveticaOblique","HelveticaBold","HelveticaBoldOblique"];
      const fallback=StandardFonts[standard[(bold?2:0)+(italic?1:0)]];
      const variant=(bold?"Bold":"")+(italic?"Italic":"")||"Regular";
      // Compare against the original run before choosing a substitute.
      // Type 3 fonts often omit their family name and usable font program.
      try {
      let useOpenSans=family==="opensans";
      if(!italic && ["arimo","inter"].includes(family) && style.text?.trim().length>=6 && style.baselineY!=null){
        const ref=style.text.trim(),target=(style.sourceWidth||style.w)-1;
        const error=async name=>{
          const key="metrics:"+name;
          if(!cache.has(key))cache.set(key,fontBytes(name).then(data=>fontkit.create(data)));
          const face=await cache.get(key);
          const units=face.layout(ref).positions.reduce((sum,pos)=>sum+pos.xAdvance,0);
          return Math.abs(units*style.fontSize/face.unitsPerEm-target);
        };
        const openName="OpenSans-"+({400:"Regular",500:"Medium",600:"SemiBold",700:"Bold"})[weight];
        useOpenSans=await error(openName)<await error("Carlito-"+variant);
      }
      const local=useOpenSans&&!italic?"OpenSans-"+({400:"Regular",500:"Medium",600:"SemiBold",700:"Bold"})[weight]:
        "Carlito-"+variant;
      // Full embedding avoids invalid glyph offsets in some Carlito subsets.
      async function embedded(name){
        if(!cache.has(name)) cache.set(name,(async()=>{
          const data=await fontBytes(name);
          const face=fontkit.create(data);
          return {font:await doc.embedFont(data,{subset:false,features:{liga:false,clig:false,calt:false,dlig:false},customName:"EMP-"+name}),face};
        })());
        return cache.get(name);
      }
      const candidates=family==="opensans"||family==="arimo"||family==="inter"||/[^\x20-\x7E\n\r]/.test(text)?[local]:[];
      for(const name of candidates){
        const {font,face}=await embedded(name);
        if(Array.from(text).every(ch=>/\s/.test(ch)||face.hasGlyphForCodePoint(ch.codePointAt(0))))return font;
      }
      }catch(err){console.warn("Using built-in PDF font",err);}
      if(!cache.has(fallback))cache.set(fallback,doc.embedFont(fallback));
      const font=await cache.get(fallback);
      try {font.encodeText(text.replace(/[\n\r]/g,""));} catch {
        throw Error("This text contains characters unavailable in the export font.");
      }
      return font;
    };
  }
  // Rasterize in an opaque buffer and overwrite masked pixels before encoding.
  // Never fall back to a PDF overlay if rendering or encoding fails.
  async function pixelPage(doc,source,w,h,masks,flow){
    const full=h+(flow?.total||0);
    const scale=Math.min(3,Math.sqrt(12000000/(w*full)),8192/Math.max(w,full));
    if(!Number.isFinite(scale)||scale<=0)throw Error("Invalid page dimensions.");
    const viewport=source.getViewport({scale,rotation:0});
    const canvas=document.createElement("canvas");
    canvas.width=Math.ceil(viewport.width);
    canvas.height=Math.ceil(viewport.height);
    try{
      const ctx=canvas.getContext("2d",{alpha:false});
      await source.render({canvasContext:ctx,viewport,background:"#fff",annotationMode:pdfjsLib.AnnotationMode.DISABLE}).promise;
      for(const m of masks){
        if(![m.x,m.y,m.w,m.h].every(Number.isFinite)||m.w<=0||m.h<=0)throw Error("Invalid edit area. Please reselect it.");
        const x=Math.floor(m.x*scale),y=Math.floor(m.y*scale);
        ctx.fillStyle=/^#[0-9a-f]{6}$/i.test(m.color)?m.color:"#ffffff";
        ctx.fillRect(x,y,Math.ceil((m.x+m.w)*scale)-x,Math.ceil((m.y+m.h)*scale)-y);
      }
      const pixels=flow?.total?insertRows(canvas,flow,scale):canvas;
      h+=flow?.total||0;
      const blob=await new Promise(resolve=>pixels.toBlob(resolve,"image/png"));
      if(!blob)throw Error("Could not flatten this page. No file saved.");
      const img=await doc.embedPng(await blob.arrayBuffer());
      const result=doc.addPage([w,h]);
      result.drawImage(img,{x:0,y:h-pixels.height/scale,width:pixels.width/scale,height:pixels.height/scale});
      return result;
    }finally{canvas.width=canvas.height=0;}
  }

  async function buildOutputDoc(entries=state.plan,composite=false) {
    const outDoc = await PDFDocument.create();
    outDoc.registerFontkit(fontkit);

    const getFont=nativeFonts(outDoc);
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

    for (const entry of entries) {
      const {width:pw,height:base}=pageDispSize(entry);
      const flow=pageFlow(entry),ph=base+flow.total;
      const edits=state.existingTextEdits[entry.id]||{};
      const alterations=state.existingImageEdits[entry.id]||{};
      const annots=state.annotations[entry.id]||[];
      const cutoff=annots.findLastIndex(a=>a.type==="whiteout");
      let copied;
      if(!composite && cutoff>=0){
        // Everything up to the last cover belongs to a disposable document.
        // No obscured font, text, source PDF, or image is copied into outDoc.
        const temp=await buildOutputDoc([entry],true);
        const view=await pdfjsLib.getDocument({data:await temp.save(),isEvalSupported:false}).promise;
        try{
          copied=await pixelPage(outDoc,await view.getPage(1),pw,ph,
            annots[cutoff] ? [{...annots[cutoff],y:annots[cutoff].y+flow.shift(annots[cutoff].y),color:annots[cutoff].bgColor}] : []);
        }finally{await view.destroy();}
        copied.setRotation(degrees(entry.turn||0));
        await drawAnnotations(copied,annots.slice(cutoff+1),ph,flow);
        continue;
      }
      if(flow.total || Object.keys(edits).length || Object.keys(alterations).length){
        const masks=Object.values(edits).map(e=>({...e.mask,color:e.bgColor}));
        for(const edit of Object.values(alterations))masks.push({...imageActionRegion(edit,edit),color:edit.bgColor});
        copied=await pixelPage(outDoc,await state.scratchPdfjsDoc.getPage(entry.pageIndex+1),pw,base,masks,flow);
      }else{
        [copied]=await outDoc.copyPages(state.scratchDoc,[entry.pageIndex]);
        outDoc.addPage(copied);
      }
      if(!composite)copied.setRotation(degrees(entry.turn||0));
      const imageEdits = state.existingImageEdits[entry.id] || {};
      const imageItems = state.existingImageItems[entry.id] || [];
      for (const key of Object.keys(imageEdits)) {
        const edit = imageEdits[key];
        const original = imageItems.find((x) => x.id === key) || edit;
        const region = {...imageActionRegion(original, edit)};region.y+=flow.shift(region.y);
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

      await drawAnnotations(copied,composite?annots.slice(0,cutoff+1):annots,ph,flow);
    }
    async function drawAnnotations(copied,list,ph,flow){
      for (const raw of list) {
        const annot={...raw,y:raw.y+flow.shift(raw.y+(raw.type==="text"?Math.min(4,raw.fontSize*.45):0))};
        if (annot.type === "whiteout") {
          const bg = hexToRgb01(annot.bgColor || "#ffffff");
          copied.drawRectangle({ x: annot.x, y: ph - annot.y - annot.h, width: annot.w, height: annot.h, color: rgb(bg.r, bg.g, bg.b) });
        } else if (annot.type === "image") {
          const embedded = await getImage(annot.dataUrl);
          copied.drawImage(embedded, { x: annot.x, y: ph - annot.y - annot.h, width: annot.w, height: annot.h });
        } else if (annot.type === "text" && annot.text.trim()) {
          const font=await getFont(annot,annot.text);
          const color=hexToRgb01(annot.color);
          const size=annot.fontSize;
          const lines=flow.lines.get(annot.id);
          lines.forEach((line,i)=>{
            if(line)copied.drawText(line,{x:annot.anchorRight?annot.anchorRight-Math.min(annot.w,font.widthOfTextAtSize(line,size)):annot.x,y:ph-annot.y-size-i*size*1.25,
              font,size:Math.min(size,annot.w/font.widthOfTextAtSize(line,1)),color:rgb(color.r,color.g,color.b)});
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
    shell.inert=true;
    try {
      const version = snapshotState();
      const outDoc = await buildOutputDoc();
      const bytes = await outDoc.save();
      if(!state.scratchDoc || version!==snapshotState())throw Error("Document changed during export. Download again.");
      downloadBytes(bytes, state.fileName.replace(/\.pdf$/i, "") + "-edited.pdf");
      saved = version;
      announceDownload("edit");
    } catch (err) {
      console.error(err);
      showToast(err.message || "Could not build PDF.");
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
      shell.inert=false;
    }
  });

  wireDropzone(dropzone, $("#edit-file-input"), (files) => loadFirstFile(files[0]));
  ["dragover", "drop"].forEach((ev) => document.addEventListener(ev, (e) => { if (!shell.hidden || !dropzone.hidden) e.preventDefault(); }));

  return { loadFirstFile, dirty, reset };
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
      pdfjsDoc = await pdfjsLib.getDocument({ isEvalSupported:false, fontExtraProperties:true, data: bytes.slice() }).promise;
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
      pdfjsDoc = await pdfjsLib.getDocument({ isEvalSupported:false, fontExtraProperties:true, data: bytes.slice() }).promise;
      await safeDestroyPdfjsDoc(prevDoc);
      fileName = file.name;
      form = srcDoc.getForm();
      const fields = form.getFields().filter(f => ["PDFTextField","PDFCheckBox","PDFRadioGroup","PDFDropdown","PDFOptionList"].some(k => f instanceof PDFLib[k]));
      $("#manual").onclick = () => {location.hash="#/edit"; EditTool.loadFirstFile(file);};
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
    } catch (err) {showToast(err.message);}
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      $("#fill-file-input").click();
    });
  }

  const widgets = new Map();
  function renderFieldInputs(fields) {
    fieldsList.replaceChildren();
    widgets.clear();
    $("#fill-info").textContent = fields.length + " supported fields. Check required fields (*) before downloading.";
    for (const field of fields) {
      const row = document.createElement("div");
      row.className = "field-row";
      const name = field.getName();
      const label = document.createElement("label");
      label.textContent = name + (field.isRequired() ? " *" : "");
      const box = field instanceof PDFLib.PDFCheckBox;
      const radio = field instanceof PDFLib.PDFRadioGroup;
      const text = field instanceof PDFLib.PDFTextField;
      const multi = !radio && field.isMultiselect?.();
      const control = document.createElement(text && field.isMultiline() ? "textarea" : box || text ? "input" : "select");
      control.id = uid();
      label.htmlFor = control.id;
      control.disabled = field.isReadOnly();
      if (box) {
        control.type = "checkbox";
        control.checked = field.isChecked();
      } else if (text) {
        if (control.tagName === "INPUT") control.type = field.isPassword() ? "password" : "text";
        control.value = field.getText() || "";
        if (field.getMaxLength()) control.maxLength = field.getMaxLength();
      } else {
        control.multiple = !!multi;
        const selected = [field.getSelected()].flat();
        if (!multi) control.add(new Option("—", ""));
        for (const option of field.getOptions()) control.add(new Option(option, option, false, selected.includes(option)));
      }
      row.append(label,control);
      fieldsList.append(row);
      const copies = [];
      function update() {
        try {
          if (box) control.checked ? field.check() : field.uncheck();
          else if (text) field.setText(control.value);
          else if (multi) field.select(Array.from(control.selectedOptions, o => o.value));
          else if (control.value) field.select(control.value);
          else field.clear();
          control.setCustomValidity("");
          copies.forEach(sync => sync());
        } catch (err) {
          control.setCustomValidity(err.message);
          showToast(name + " could not be updated.");
        }
      }
      control.oninput = update;
      control.onfocus = () => copies[0]?.()?.scrollIntoView({block:"nearest"});
      widgets.set(name, (wrap,rect,annotation) => {
        const input = radio ? document.createElement("input") : control.cloneNode(true);
        if (radio) input.type = "radio";
        const choice = annotation.buttonValue;
        input.removeAttribute("id");
        input.setAttribute("aria-label", name + (radio ? " "+choice : ""));
        input.className = "on-page";
        input.disabled = control.disabled;
        const [x,y,w,h] = rect;
        Object.assign(input.style,{left:x+"px",top:y+"px",width:w+"px",height:h+"px",fontSize:Math.min(15,h*.7)+"px"});
        const sync = () => {
          if (radio) input.checked = choice === control.value;
          else if (box) input.checked = control.checked;
          else if (multi) Array.from(input.options).forEach((o,i)=>o.selected=control.options[i].selected);
          else if (input.value !== control.value) input.value = control.value;
          return input;
        };
        input.oninput = () => {
          if (radio) control.value = choice;
          else if (box) control.checked = input.checked;
          else if (multi) Array.from(control.options).forEach((o,i)=>o.selected=input.options[i].selected);
          else control.value = input.value;
          update();
        };
        copies.push(sync);
        wrap.append(sync());
      });
    }
  }
  async function renderPreviewPages() {
    pageScrollEl.replaceChildren();
    const doc = pdfjsDoc;
    for (let i=1;i<=doc.numPages;i++) {
      const page = await doc.getPage(i);
      if (doc !== pdfjsDoc) return;
      const wrap = document.createElement("div");
      wrap.className = "page-wrap";
      const canvas = wrap.appendChild(document.createElement("canvas"));
      pageScrollEl.append(wrap);
      const viewport = await renderPdfPageHiDPI(page, canvas, 1.05,{annotationMode:pdfjsLib.AnnotationMode.ENABLE_FORMS});
      for(const a of await page.getAnnotations()) {
        if (a.subtype !== "Widget" || a.hidden || !widgets.has(a.fieldName)) continue;
        const [x,y,r,b] = viewport.convertToViewportRectangle(a.rect);
        widgets.get(a.fieldName)(wrap,[Math.min(x,r),Math.min(y,b),Math.abs(r-x),Math.abs(b-y)],a);
      }
    }
  }
  $("#btn-fill-download").onclick = async function() {
    this.disabled = true;
    try {
      const invalid = fieldsList.querySelector(":invalid");
      if (invalid) return invalid.reportValidity();
      if ([...fieldsList.querySelectorAll("input,textarea,select")].some(el=>/[^\x00-\x7f]/.test(el.value))) {
        srcDoc.registerFontkit(fontkit);
        const font = await srcDoc.embedFont(await fontBytes("Carlito-Regular"),{subset:false});
        form.updateFieldAppearances(font);
      } else form.updateFieldAppearances();
      let bytes = await srcDoc.save({updateFieldAppearances:false});
      if ($("#fill-flatten").checked) {
        const copy = await PDFDocument.load(bytes);
        copy.getForm().flatten({updateFieldAppearances:false});
        // Some radio groups leave references to removed widget objects.
        for (const page of copy.getPages()) {
          const list = page.node.Annots();
          if (!list) continue;
          for (let i=list.size()-1;i>=0;i--) {
            const obj = copy.context.lookup(list.get(i));
            if (!obj || String(obj.get?.(PDFLib.PDFName.of("Subtype"))) === "/Widget") list.remove(i);
          }
        }
        bytes = await copy.save();
      }
      downloadBytes(bytes,fileName.replace(/\.pdf$/i,"-filled.pdf"));
      announceDownload("fill");
    } catch(err) { showToast("Could not export form. "+err.message); }
    finally { this.disabled = false; }
  };
  wireDropzone(dropzone,$("#fill-file-input"),files=>load(files[0]));
})();
renderRoute();
