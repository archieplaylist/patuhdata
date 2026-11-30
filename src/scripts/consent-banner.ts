export {};

interface ConsentCategories {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
}

interface StoredConsent {
  policyVersion: string;
  visitorId: string;
  categories: ConsentCategories;
  updatedAt: string;
}

interface BannerConfig {
  enabled: boolean;
  position: "bottom-bar" | "bottom-left" | "bottom-right";
  theme: "light" | "dark";
  accentColor: string;
  showPoweredBy: boolean;
  defaultLocale: "id" | "en";
  titleId: string;
  titleEn: string;
  descriptionId: string;
  descriptionEn: string;
}

declare global {
  interface Window {
    PatuhConsent?: {
      getConsent: () => ConsentCategories | null;
      openPreferences: () => void;
      onChange: (cb: (categories: ConsentCategories) => void) => void;
    };
  }
}

(function () {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const STORAGE_KEY = "patuh_consent_v1";
  const currentScript = document.currentScript as HTMLScriptElement | null;
  const siteKey = currentScript?.getAttribute("data-site-key") || "";
  const forcedLang = currentScript?.getAttribute("data-lang") as "id" | "en" | null;
  const apiOrigin = currentScript?.src
    ? new URL(currentScript.src).origin
    : window.location.origin;

  if (!siteKey) return;

  const listeners: Array<(c: ConsentCategories) => void> = [];
  let activeConsent: ConsentCategories | null = null;
  let policyVersion = "1.0.0";
  let bannerConfig: BannerConfig = {
    enabled: true,
    position: "bottom-bar",
    theme: "light",
    accentColor: "#0f172a",
    showPoweredBy: true,
    defaultLocale: "id",
    titleId: "Kami menghargai privasi Anda",
    titleEn: "We value your privacy",
    descriptionId:
      "Kami menggunakan cookie sesuai UU PDP & GDPR. Anda dapat mengatur preferensi cookie Anda.",
    descriptionEn:
      "We use cookies in compliance with UU PDP & GDPR. You may manage your cookie preferences.",
  };

  function getOrCreateVisitorId(): string {
    const existing = readStoredConsent();
    if (existing?.visitorId) return existing.visitorId;
    const rand =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `v_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    return rand;
  }

  function readStoredConsent(): StoredConsent | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as StoredConsent;
    } catch {
      return null;
    }
  }

  /**
   * Declarative Script Blocker:
   * Activates <script type="text/plain" data-consent-category="analytics|marketing">
   * once matching consent is granted.
   */
  function unblockConsentedScripts(categories: ConsentCategories) {
    const blocked = document.querySelectorAll<HTMLScriptElement>(
      'script[type="text/plain"][data-consent-category]'
    );
    blocked.forEach((node) => {
      if (node.dataset.patuhActivated === "true") return;
      const cat = node.getAttribute("data-consent-category");
      const allowed =
        cat === "necessary" ||
        (cat === "analytics" && categories.analytics) ||
        (cat === "marketing" && categories.marketing);

      if (!allowed) return;
      node.dataset.patuhActivated = "true";

      const replacement = document.createElement("script");
      for (const attr of Array.from(node.attributes)) {
        if (attr.name === "type" || attr.name === "data-consent-category") continue;
        replacement.setAttribute(attr.name, attr.value);
      }
      replacement.type = "text/javascript";
      if (node.src) {
        replacement.src = node.src;
      } else {
        replacement.text = node.text;
      }
      node.parentNode?.insertBefore(replacement, node.nextSibling);
    });
  }

  function notifyListeners(categories: ConsentCategories) {
    for (const cb of listeners) {
      try {
        cb(categories);
      } catch {
        // Ignore user callback errors
      }
    }
  }

  function sendAuditLog(visitorId: string, categories: ConsentCategories, locale: "id" | "en") {
    try {
      void fetch(`${apiOrigin}/api/public/consent-log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          siteKey,
          visitorId,
          policyVersion,
          locale,
          categories,
        }),
      });
    } catch {
      // Non-blocking audit log
    }
  }

  function saveConsent(categories: ConsentCategories, locale: "id" | "en") {
    const visitorId = getOrCreateVisitorId();
    activeConsent = categories;
    const payload: StoredConsent = {
      policyVersion,
      visitorId,
      categories,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Storage unavailable
    }
    unblockConsentedScripts(categories);
    notifyListeners(categories);
    sendAuditLog(visitorId, categories, locale);
  }

  let shadowRootRef: ShadowRoot | null = null;
  let showPrefsMode = false;

  function renderUI(visible: boolean) {
    let host = document.getElementById("patuhdata-consent-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "patuhdata-consent-host";
      document.body.appendChild(host);
      shadowRootRef = host.attachShadow({ mode: "open" });
    }
    const root = shadowRootRef;
    if (!root) return;

    const locale: "id" | "en" = forcedLang || bannerConfig.defaultLocale || "id";
    const isDark = bannerConfig.theme === "dark";
    const bg = isDark ? "#0f172a" : "#ffffff";
    const fg = isDark ? "#f8fafc" : "#0f172a";
    const muted = isDark ? "#94a3b8" : "#475569";
    const border = isDark ? "#334155" : "#e2e8f0";
    const accent = bannerConfig.accentColor || "#0f172a";

    const posCss =
      bannerConfig.position === "bottom-left"
        ? "left: 16px; bottom: 16px; max-width: 400px;"
        : bannerConfig.position === "bottom-right"
          ? "right: 16px; bottom: 16px; max-width: 400px;"
          : "left: 16px; right: 16px; bottom: 16px; max-width: 960px; margin: 0 auto;";

    const copy =
      locale === "en"
        ? {
            title: bannerConfig.titleEn,
            desc: bannerConfig.descriptionEn,
            acceptAll: "Accept All",
            rejectAll: "Reject Non-Essential",
            prefs: "Customize",
            savePrefs: "Save Preferences",
            reopen: "Cookie Settings",
            necessary: "Strictly Necessary (Always On)",
            analytics: "Analytics & Performance",
            marketing: "Marketing & Personalization",
          }
        : {
            title: bannerConfig.titleId,
            desc: bannerConfig.descriptionId,
            acceptAll: "Terima Semua",
            rejectAll: "Tolak Non-Esensial",
            prefs: "Atur Preferensi",
            savePrefs: "Simpan Pilihan",
            reopen: "Pengaturan Cookie",
            necessary: "Cookie Esensial (Wajib Aktif)",
            analytics: "Analitik & Kinerja",
            marketing: "Pemasaran & Personalisasi",
          };

    const analyticsChecked = activeConsent?.analytics ?? false;
    const marketingChecked = activeConsent?.marketing ?? false;

    root.innerHTML = `
      <style>
        .pd-box { position: fixed; z-index: 2147483647; ${posCss} background: ${bg}; color: ${fg}; border: 1px solid ${border}; border-radius: 14px; padding: 18px 20px; box-shadow: 0 12px 32px rgba(15,23,42,0.18); font-family: system-ui, -apple-system, sans-serif; }
        .pd-title { font-size: 15px; font-weight: 700; margin: 0 0 6px; }
        .pd-desc { font-size: 13px; color: ${muted}; margin: 0 0 14px; line-height: 1.5; }
        .pd-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
        .pd-btn { cursor: pointer; border-radius: 8px; padding: 8px 14px; font-size: 12px; font-weight: 600; border: 1px solid ${border}; background: transparent; color: ${fg}; }
        .pd-btn-primary { background: ${accent}; border-color: ${accent}; color: #ffffff; }
        .pd-toggles { display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px; font-size: 13px; }
        .pd-toggle { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; border: 1px solid ${border}; border-radius: 8px; }
        .pd-reopen { position: fixed; z-index: 2147483646; left: 16px; bottom: 16px; cursor: pointer; border-radius: 999px; border: 1px solid ${border}; background: ${bg}; color: ${fg}; padding: 7px 12px; font-size: 11px; font-weight: 600; box-shadow: 0 4px 12px rgba(0,0,0,0.12); font-family: system-ui, sans-serif; }
        .pd-powered { margin-top: 10px; font-size: 10px; color: ${muted}; }
      </style>
      ${
        visible
          ? `<div class="pd-box" role="dialog" aria-label="Cookie Consent">
              <div class="pd-title">${copy.title}</div>
              <div class="pd-desc">${copy.desc}</div>
              ${
                showPrefsMode
                  ? `<div class="pd-toggles">
                      <label class="pd-toggle"><span>${copy.necessary}</span><input type="checkbox" checked disabled /></label>
                      <label class="pd-toggle"><span>${copy.analytics}</span><input id="pd-analytics" type="checkbox" ${analyticsChecked ? "checked" : ""} /></label>
                      <label class="pd-toggle"><span>${copy.marketing}</span><input id="pd-marketing" type="checkbox" ${marketingChecked ? "checked" : ""} /></label>
                    </div>`
                  : ""
              }
              <div class="pd-actions">
                <button class="pd-btn pd-btn-primary" id="pd-accept">${copy.acceptAll}</button>
                <button class="pd-btn" id="pd-reject">${copy.rejectAll}</button>
                ${
                  showPrefsMode
                    ? `<button class="pd-btn pd-btn-primary" id="pd-save">${copy.savePrefs}</button>`
                    : `<button class="pd-btn" id="pd-prefs">${copy.prefs}</button>`
                }
              </div>
              ${bannerConfig.showPoweredBy ? `<div class="pd-powered">Powered by PatuhData (UU PDP &amp; GDPR)</div>` : ""}
            </div>`
          : `<button class="pd-reopen" id="pd-reopen">${copy.reopen}</button>`
      }
    `;

    root.getElementById("pd-accept")?.addEventListener("click", () => {
      saveConsent({ necessary: true, analytics: true, marketing: true }, locale);
      showPrefsMode = false;
      renderUI(false);
    });

    root.getElementById("pd-reject")?.addEventListener("click", () => {
      saveConsent({ necessary: true, analytics: false, marketing: false }, locale);
      showPrefsMode = false;
      renderUI(false);
    });

    root.getElementById("pd-prefs")?.addEventListener("click", () => {
      showPrefsMode = true;
      renderUI(true);
    });

    root.getElementById("pd-save")?.addEventListener("click", () => {
      const a = (root.getElementById("pd-analytics") as HTMLInputElement | null)?.checked ?? false;
      const m = (root.getElementById("pd-marketing") as HTMLInputElement | null)?.checked ?? false;
      saveConsent({ necessary: true, analytics: a, marketing: m }, locale);
      showPrefsMode = false;
      renderUI(false);
    });

    root.getElementById("pd-reopen")?.addEventListener("click", () => {
      showPrefsMode = true;
      renderUI(true);
    });
  }

  window.PatuhConsent = {
    getConsent: () => activeConsent,
    openPreferences: () => {
      showPrefsMode = true;
      renderUI(true);
    },
    onChange: (cb) => {
      listeners.push(cb);
      if (activeConsent) cb(activeConsent);
    },
  };

  async function boot() {
    try {
      const res = await fetch(
        `${apiOrigin}/api/public/sites/${encodeURIComponent(siteKey)}/consent-config`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.policyVersion) policyVersion = data.policyVersion;
        if (data.config) bannerConfig = { ...bannerConfig, ...data.config };
      }
    } catch {
      // Fallback to default banner config
    }

    if (!bannerConfig.enabled) return;

    const stored = readStoredConsent();
    if (stored && stored.policyVersion === policyVersion) {
      activeConsent = stored.categories;
      unblockConsentedScripts(stored.categories);
      notifyListeners(stored.categories);
      renderUI(false);
    } else {
      renderUI(true);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      void boot();
    });
  } else {
    void boot();
  }
})();
