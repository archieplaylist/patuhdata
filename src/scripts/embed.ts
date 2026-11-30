(function () {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const currentScript = document.currentScript as HTMLScriptElement | null;
  const scriptOrigin = currentScript?.src
    ? new URL(currentScript.src).origin
    : window.location.origin;

  async function mountContainer(el: HTMLElement) {
    const siteKey = el.getAttribute("data-site");
    const docType = el.getAttribute("data-patuh-doc") || "privacy";
    const lang = el.getAttribute("data-lang") || "id";

    if (!siteKey) return;
    el.innerHTML = `<p style="font-family:system-ui,sans-serif;font-size:14px;color:#64748b;">Memuat dokumen legal...</p>`;

    try {
      const res = await fetch(
        `${scriptOrigin}/api/public/sites/${encodeURIComponent(siteKey)}/docs/${encodeURIComponent(docType)}?lang=${encodeURIComponent(lang)}`
      );
      if (!res.ok) throw new Error("Failed to load legal document");
      const data = await res.json();

      const shadow = el.shadowRoot || el.attachShadow({ mode: "open" });
      shadow.innerHTML = `
        <style>
          :host { display: block; font-family: system-ui, -apple-system, sans-serif; color: #0f172a; line-height: 1.7; }
          .patuh-meta { font-size: 12px; color: #64748b; margin-bottom: 16px; display: flex; justify-content: space-between; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; }
          h1 { font-size: 1.75rem; margin: 0 0 0.75rem; }
          h2 { font-size: 1.15rem; margin: 1.5rem 0 0.5rem; }
          p { margin: 0 0 0.85rem; }
          blockquote { border-left: 3px solid #0284c7; background: #f0f9ff; padding: 8px 12px; margin: 10px 0; font-size: 0.85rem; color: #0369a1; }
          hr { border: 0; border-top: 1px solid #e2e8f0; margin: 18px 0; }
          .patuh-footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; }
        </style>
        <div class="patuh-meta">
          <span>Versi v${data.version}</span>
          <span>Auto-Sync PatuhData</span>
        </div>
        <div>${data.html}</div>
        ${
          data.showPoweredBy
            ? `<div class="patuh-footer">Powered by PatuhData &mdash; UU PDP &amp; GDPR Compliance</div>`
            : ""
        }
      `;
    } catch {
      el.innerHTML = `<p style="font-family:system-ui,sans-serif;font-size:14px;color:#dc2626;">Gagal memuat dokumen legal.</p>`;
    }
  }

  function init() {
    const nodes = document.querySelectorAll<HTMLElement>("[data-patuh-doc]");
    nodes.forEach((el) => {
      void mountContainer(el);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
