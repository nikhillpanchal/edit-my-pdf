/**
 * Google Analytics 4 loader.
 *
 * 1. Create a GA4 property at https://analytics.google.com
 * 2. Copy your Measurement ID (looks like "G-XXXXXXXXXX")
 * 3. Paste it below, replacing "G-XXXXXXXXXX"
 *
 * Once that's live, GA's own dashboard (Reports → Realtime, and
 * Reports → Demographics → Country) will show you how many people
 * are on the site right now and which countries they're visiting from.
 * No other code changes are needed — this file loads the standard
 * gtag.js snippet and fires a pageview plus a few useful custom events.
 */
(function () {
  var MEASUREMENT_ID = "G-S2SN77NFSD"; // <-- replace with your real GA4 ID

  if (!MEASUREMENT_ID || MEASUREMENT_ID.indexOf("XXXX") !== -1) {
    // No real ID configured yet — skip loading GA so the console stays clean.
    window.gtag = function () {};
    return;
  }

  var script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + MEASUREMENT_ID;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;

  gtag("js", new Date());
  gtag("config", MEASUREMENT_ID, { anonymize_ip: true });

  // Track which tool people open, and successful downloads, as custom events.
  // app.js calls these helper functions — safe no-ops if GA isn't configured.
  window.trackToolOpen = function (toolName) {
    gtag("event", "tool_open", { tool_name: toolName });
  };
  window.trackDownload = function (toolName) {
    gtag("event", "pdf_downloaded", { tool_name: toolName });
  };
})();

// Always-safe fallbacks in case GA is disabled above.
window.trackToolOpen = window.trackToolOpen || function () {};
window.trackDownload = window.trackDownload || function () {};
