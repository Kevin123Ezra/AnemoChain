/* AnemoChain web app — replaces the Flutter mobile client.
 *
 * Flow (same as the mobile app):
 *   1. POST /api/predict           → two-layer validation gate + ONNX inference
 *   2. POST /api/blockchain_sync   → SHA-256 hash sealed on the ledger ("Blockchain First")
 *   3. Record + photo kept locally (IndexedDB in this browser)
 *   4. POST /api/screenings        → user chooses to sync to the hospital DB ("Database Last")
 */
(() => {
  "use strict";

  // ---------------------------------------------------------------- icons
  const ICONS = {
    drop: '<path d="M12 3.5c3 3.7 5 6.6 5 9.1a5 5 0 0 1-10 0c0-2.5 2-5.4 5-9.1z"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    gallery: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
    sync: '<path d="M20 17.6A5 5 0 0 0 18 8h-1.3A8 8 0 1 0 4 16.3"/><path d="M8 17l4 4 4-4M12 12v9"/>',
    bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
    warn: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    check: '<circle cx="12" cy="12" r="10"/><path d="M8 12l3 3 5-6"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    home: '<path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
    upload: '<path d="M16 16l-4-4-4 4M12 12v9"/><path d="M20.4 18.4A5 5 0 0 0 18 9h-1.3A8 8 0 1 0 3 16.3"/>',
    cloudDone: '<path d="M18 10h-1.3A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/><path d="M9 15l2 2 4-4"/>',
    analytics: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    error: '<circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/>',
    router: '<rect x="2" y="14" width="20" height="8" rx="2"/><path d="M6 18h.01M10 18h.01M15 10a4 4 0 0 0-6 0M18 7a8 8 0 0 0-12 0"/>',
    flip: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
    back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  };
  const icon = (name) =>
    `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  const hydrateIcons = (root = document) =>
    root.querySelectorAll("[data-icon]").forEach((el) => {
      el.innerHTML = icon(el.dataset.icon);
      el.removeAttribute("data-icon");
    });

  // ---------------------------------------------------------------- helpers
  const $ = (sel, root = document) => root.querySelector(sel);
  const app = $("#app");
  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (v, d = 2) => (typeof v === "number" && isFinite(v) ? v.toFixed(d) : Number(v || 0).toFixed(d));
  const parseTs = (ts) => new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(ts) ? ts : ts + "Z");
  const fmtTs = (ts) => parseTs(ts).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  const parseColors = (cd) => {
    if (!cd) return null;
    try {
      let c = typeof cd === "string" ? JSON.parse(cd) : cd;
      if (typeof c === "string") c = JSON.parse(c);
      return c && typeof c === "object" ? c : null;
    } catch {
      return null;
    }
  };

  let analyzing = false; // blocks hash routing while a screening is in flight

  // ---------------------------------------------------------------- settings & session
  const defaultServer = () =>
    location.protocol.startsWith("http") ? location.origin : "http://localhost:8000";
  const getServer = () => (localStorage.getItem("server_url") || defaultServer()).replace(/\/+$/, "");
  const setServer = (url) => {
    const v = url.trim();
    if (v) localStorage.setItem("server_url", v);
    else localStorage.removeItem("server_url");
  };
  const getSession = () => {
    try {
      return JSON.parse(localStorage.getItem("session") || "null");
    } catch {
      return null;
    }
  };
  const setSession = (s) => (s ? localStorage.setItem("session", JSON.stringify(s)) : localStorage.removeItem("session"));

  async function api(path, opts = {}) {
    let res;
    try {
      res = await fetch(getServer() + path, opts);
    } catch (e) {
      const err = new Error(`Cannot reach the server at ${getServer()}. Check that the backend is running and the server address in Settings is correct.`);
      err.network = true;
      throw err;
    }
    let body = null;
    const text = await res.text();
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    if (!res.ok) {
      const err = new Error((body && body.detail) || `Request failed (HTTP ${res.status})`);
      err.status = res.status;
      err.body = body;
      throw err;
    }
    return body;
  }

  // ---------------------------------------------------------------- local store (IndexedDB)
  const DB_NAME = "anemochain";
  const STORE = "screenings";
  let dbPromise = null;
  const openDb = () =>
    (dbPromise ||= new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const s = req.result.createObjectStore(STORE, { keyPath: "tx_id" });
        s.createIndex("patient_id", "patient_id");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }));
  async function tx(mode, fn) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const result = fn(t.objectStore(STORE));
      t.oncomplete = () => resolve(result && "result" in result ? result.result : undefined);
      t.onerror = () => reject(t.error);
    });
  }
  const store = {
    put: (rec) => tx("readwrite", (s) => s.put(rec)),
    get: (id) => tx("readonly", (s) => s.get(id)),
    del: (id) => tx("readwrite", (s) => s.delete(id)),
    byPatient: async (pid) => {
      const list = await tx("readonly", (s) => s.index("patient_id").getAll(pid));
      return (list || []).sort((a, b) => parseTs(b.timestamp) - parseTs(a.timestamp));
    },
  };

  // ---------------------------------------------------------------- UI primitives
  function toast(msg, kind = "") {
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.textContent = msg;
    $("#toastRoot").appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  const modalRoot = $("#modalRoot");
  let modalCleanup = null;
  function closeModal() {
    if (modalCleanup) modalCleanup();
    modalCleanup = null;
    modalRoot.classList.add("hidden");
    modalRoot.innerHTML = "";
  }
  function openModal(html, { wide = false, onClose = null, dismissable = true } = {}) {
    closeModal();
    modalRoot.innerHTML = `<div class="modal ${wide ? "wide" : ""}">${html}</div>`;
    modalRoot.classList.remove("hidden");
    hydrateIcons(modalRoot);
    modalCleanup = onClose;
    modalRoot.onclick = (e) => {
      if (dismissable && e.target === modalRoot) closeModal();
    };
    return modalRoot.firstElementChild;
  }
  function confirmDialog({ title, body, ok = "OK", okClass = "btn-primary", iconName = "info" }) {
    return new Promise((resolve) => {
      const m = openModal(
        `<h3>${icon(iconName)} ${esc(title)}</h3>${body}
         <div class="modal-actions">
           <button class="btn btn-ghost" data-act="cancel">Cancel</button>
           <button class="btn ${okClass}" data-act="ok">${esc(ok)}</button>
         </div>`,
        { onClose: () => resolve(false) }
      );
      m.querySelector('[data-act="cancel"]').onclick = () => closeModal();
      m.querySelector('[data-act="ok"]').onclick = () => {
        modalCleanup = null;
        closeModal();
        resolve(true);
      };
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modalRoot.classList.contains("hidden")) closeModal();
  });

  function showSettings() {
    const m = openModal(`
      <h3>${icon("router")} Server Settings</h3>
      <p class="muted">Address of the AnemoChain backend API. Leave blank to use this website's own server.</p>
      <div class="field">
        <label for="srv">Backend URL</label>
        <input id="srv" placeholder="${esc(defaultServer())}" value="${esc(localStorage.getItem("server_url") || "")}" />
      </div>
      <div class="detail-small">Currently using: <span class="mono">${esc(getServer())}</span></div>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="test">Test connection</button>
        <button class="btn btn-ghost" data-act="cancel">Cancel</button>
        <button class="btn btn-primary" data-act="save">Save</button>
      </div>`);
    const input = m.querySelector("#srv");
    m.querySelector('[data-act="cancel"]').onclick = closeModal;
    m.querySelector('[data-act="save"]').onclick = () => {
      setServer(input.value);
      closeModal();
      toast("Server address saved.", "success");
    };
    m.querySelector('[data-act="test"]').onclick = async () => {
      const url = (input.value.trim() || defaultServer()).replace(/\/+$/, "");
      try {
        const r = await fetch(url + "/api/health");
        if (!r.ok) throw new Error();
        toast("Connected to the backend.", "success");
      } catch {
        toast(`Could not reach ${url}`, "error");
      }
    };
  }

  // ---------------------------------------------------------------- shell / nav
  function updateShell(route) {
    const s = getSession();
    const signedIn = !!s;
    $("#topbar").classList.toggle("hidden", !signedIn);
    if (signedIn) {
      $("#userChip").textContent = s.name ? `${s.name} · ${s.patient_id}` : s.patient_id;
      document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("active", a.dataset.nav === route));
    }
  }
  $("#settingsBtn").onclick = showSettings;
  $("#logoutBtn").onclick = async () => {
    const ok = await confirmDialog({
      title: "Log out",
      body: "<p>Your screening history stays saved in this browser and will be here when you log back in.</p>",
      ok: "Log out",
      iconName: "logout",
    });
    if (!ok) return;
    setSession(null);
    location.hash = "#/login";
  };

  // ---------------------------------------------------------------- views: auth
  function authLayout(formHtml) {
    return `
      <div class="auth-wrap">
        <section class="auth-hero">
          <div>
            <span class="brand"><span class="brand-mark">${icon("drop")}</span> AnemoChain</span>
            <h1>Anemia screening from a single eyelid photo.</h1>
            <p>No needle, no lab. Our AI reads the colour of your inner eyelid (conjunctiva), and every result is sealed on a blockchain ledger so it can never be quietly altered.</p>
          </div>
          <div class="hero-points">
            <div class="hero-point"><div class="bubble">${icon("eye")}</div><div><b>Two-layer validation gate</b><span>Blurry, dark or non-eye photos are rejected before any diagnosis.</span></div></div>
            <div class="hero-point"><div class="bubble">${icon("analytics")}</div><div><b>171-feature colour analysis</b><span>RGB, CIE LAB, HSV and YCbCr pallor indices, run through an ONNX model.</span></div></div>
            <div class="hero-point"><div class="bubble">${icon("shield")}</div><div><b>Tamper-evident records</b><span>Each result is SHA-256 hashed onto the ledger before it reaches a database.</span></div></div>
          </div>
        </section>
        <section class="auth-form">
          <button class="icon-btn auth-settings" data-act="settings" title="Server settings">${icon("settings")}</button>
          ${formHtml}
        </section>
      </div>`;
  }

  function renderLogin() {
    app.innerHTML = authLayout(`
      <h2>Welcome back</h2>
      <p class="page-sub">Sign in with your patient ID to start screening.</p>
      <form id="loginForm" novalidate>
        <div class="field"><label for="nik">NIK (National ID / Patient ID)</label><input id="nik" inputmode="numeric" autocomplete="username" required /></div>
        <div class="field"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" required /></div>
        <button class="btn btn-primary btn-block" type="submit">Log in</button>
      </form>
      <div class="auth-switch">Don't have an account? <a href="#/register">Register a patient ID</a></div>`);
    $('[data-act="settings"]').onclick = showSettings;
    const form = $("#loginForm");
    form.onsubmit = async (e) => {
      e.preventDefault();
      const nik = $("#nik").value.trim();
      const password = $("#pw").value;
      if (!nik || !password) return toast("Enter your NIK and password.", "error");
      const btn = form.querySelector("button");
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Signing in…';
      try {
        const data = await api("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nik, password }),
        });
        setSession({ patient_id: data.patient_id, name: data.name });
        location.hash = "#/home";
      } catch (err) {
        toast(err.status === 401 ? "Login failed. Check your NIK and password." : err.message, "error");
        btn.disabled = false;
        btn.textContent = "Log in";
      }
    };
  }

  function renderRegister() {
    app.innerHTML = authLayout(`
      <h2>Create an account</h2>
      <p class="page-sub">Register a patient ID to keep a screening history.</p>
      <form id="regForm" novalidate>
        <div class="field"><label for="nik">Full NIK (National ID)</label><input id="nik" inputmode="numeric" required /></div>
        <div class="field"><label for="name">Full patient name</label><input id="name" autocomplete="name" required /></div>
        <div class="field"><label for="pw">Password</label><input id="pw" type="password" autocomplete="new-password" required /></div>
        <div class="field"><label for="pw2">Confirm password</label><input id="pw2" type="password" autocomplete="new-password" required /></div>
        <button class="btn btn-primary btn-block" type="submit">Register</button>
      </form>
      <div class="auth-switch">Already registered? <a href="#/login">Log in</a></div>`);
    $('[data-act="settings"]').onclick = showSettings;
    const form = $("#regForm");
    form.onsubmit = async (e) => {
      e.preventDefault();
      const nik = $("#nik").value.trim();
      const name = $("#name").value.trim();
      const password = $("#pw").value;
      if (!nik || !name || !password) return toast("Fill in every field.", "error");
      if (password !== $("#pw2").value) return toast("The passwords don't match.", "error");
      const btn = form.querySelector("button");
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Registering…';
      try {
        await api("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nik, name, password }),
        });
        toast("Registration successful. Please log in.", "success");
        location.hash = "#/login";
      } catch (err) {
        toast(err.status === 400 ? "That patient ID is already registered." : err.message, "error");
        btn.disabled = false;
        btn.textContent = "Register";
      }
    };
  }

  // ---------------------------------------------------------------- views: home
  async function renderHome() {
    const s = getSession();
    const first = (s.name || "").split(" ")[0] || "there";
    app.innerHTML = `
      <section class="hero-banner">
        <p class="hello">Hello, ${esc(first)}!</p>
        <h1>Fast anemia screening</h1>
        <span class="id-pill">Your ID: ${esc(s.patient_id)}</span>
      </section>

      <div class="tip">${icon("bulb")}<div><b>Screening tip:</b> pull the lower eyelid down gently and point the camera <b>only</b> at the pink inner eyelid. Avoid facial skin and the white of the eye, and use good, even lighting.</div></div>

      <div class="actions">
        <button class="action" data-act="camera" style="--accent:#1E88E5;--soft:#e3f0fc;--tint:#f3f9ff">
          <div class="action-icon">${icon("camera")}</div>
          <b>Take a photo</b><span>Use your camera to capture the conjunctiva</span>
        </button>
        <button class="action" data-act="upload" style="--accent:#00B4D8;--soft:#dff6fb;--tint:#f2fcfe">
          <div class="action-icon">${icon("gallery")}</div>
          <b>Upload a photo</b><span>Choose a saved image from your device</span>
        </button>
        <button class="action" data-act="history" style="--accent:#43A047;--soft:#e5f4e6;--tint:#f4fbf4">
          <div class="action-icon">${icon("sync")}</div>
          <b>History &amp; sync</b><span>Review results and send them to the hospital</span>
        </button>
      </div>
      <p class="dropzone-hint">You can also drag and drop a photo anywhere on this page.</p>

      <div class="stats" id="stats"></div>
      <p class="disclaimer">AnemoChain is a pre-screening tool, not a diagnosis. Confirm any result with a laboratory haemoglobin test.</p>`;

    $('[data-act="camera"]').onclick = openCamera;
    $('[data-act="upload"]').onclick = () => $("#galleryInput").click();
    $('[data-act="history"]').onclick = () => (location.hash = "#/history");

    const recs = await store.byPatient(s.patient_id).catch(() => []);
    const anemia = recs.filter((r) => r.anemia_status === "Anemia").length;
    const synced = recs.filter((r) => r.is_synced_to_db).length;
    const statsEl = $("#stats");
    if (statsEl)
      statsEl.innerHTML = `
        <div class="stat"><div class="n">${recs.length}</div><div class="l">Screenings in this browser</div></div>
        <div class="stat"><div class="n" style="color:var(--red)">${anemia}</div><div class="l">Flagged as anemia risk</div></div>
        <div class="stat"><div class="n" style="color:var(--blue)">${synced}/${recs.length}</div><div class="l">Saved to the hospital database</div></div>`;
  }

  // ---------------------------------------------------------------- image intake
  $("#galleryInput").onchange = (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (f) confirmImage(f);
  };
  $("#cameraInput").onchange = (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (f) confirmImage(f);
  };

  // Drag & drop on the home screen
  let dragDepth = 0;
  window.addEventListener("dragenter", (e) => {
    if (!getSession() || currentRoute() !== "home" || ![...(e.dataTransfer?.types || [])].includes("Files")) return;
    dragDepth++;
    document.body.classList.add("dragging");
  });
  window.addEventListener("dragleave", () => {
    if (--dragDepth <= 0) {
      dragDepth = 0;
      document.body.classList.remove("dragging");
    }
  });
  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("drop", (e) => {
    e.preventDefault();
    dragDepth = 0;
    document.body.classList.remove("dragging");
    if (!getSession() || currentRoute() !== "home") return;
    const f = [...(e.dataTransfer?.files || [])].find((x) => x.type.startsWith("image/"));
    if (f) confirmImage(f);
    else toast("Drop an image file.", "error");
  });

  async function openCamera() {
    // Live camera needs a secure context (https or localhost). Otherwise let the
    // phone's native camera handle it through the capture attribute.
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      $("#cameraInput").click();
      return;
    }
    let facing = "user";
    let stream = null;
    const stop = () => stream && stream.getTracks().forEach((t) => t.stop());
    const m = openModal(
      `<h3>${icon("camera")} Capture conjunctiva</h3>
       <div class="camera-box"><video playsinline autoplay muted></video><div class="guide"></div><div class="guide-label">Fit the inner lower eyelid inside the outline</div></div>
       <div class="modal-actions">
         <button class="btn btn-ghost" data-act="flip">${icon("flip")} Switch camera</button>
         <button class="btn btn-ghost" data-act="cancel">Cancel</button>
         <button class="btn btn-primary" data-act="snap">${icon("camera")} Capture</button>
       </div>`,
      { wide: true, onClose: stop }
    );
    const video = m.querySelector("video");
    const start = async () => {
      stop();
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1440 } },
          audio: false,
        });
        video.srcObject = stream;
      } catch (err) {
        closeModal();
        toast("Camera unavailable — choose or take a photo instead.", "error");
        $("#cameraInput").click();
      }
    };
    m.querySelector('[data-act="cancel"]').onclick = closeModal;
    m.querySelector('[data-act="flip"]').onclick = () => {
      facing = facing === "user" ? "environment" : "user";
      start();
    };
    m.querySelector('[data-act="snap"]').onclick = () => {
      if (!video.videoWidth) return;
      const c = document.createElement("canvas");
      c.width = video.videoWidth;
      c.height = video.videoHeight;
      c.getContext("2d").drawImage(video, 0, 0);
      c.toBlob(
        (blob) => {
          closeModal();
          if (blob) confirmImage(new File([blob], `capture_${Date.now()}.jpg`, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.95
      );
    };
    start();
  }

  // The model was trained on *segmented* palpebral conjunctiva: full-frame PNGs
  // where everything except the inner eyelid is transparent. The user traces the
  // inner eyelid here and we send the same format, so the sclera, iris and skin
  // don't skew the colour statistics.
  const MAX_SIDE = 1200;
  const loadImage = (file) =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("This image could not be opened."));
      };
      img.src = url;
    });
  const polyArea = (pts) => {
    let a = 0;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j].x + pts[i].x) * (pts[j].y - pts[i].y);
    return Math.abs(a / 2);
  };
  function maskedPng(img, pts) {
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, c.width, c.height);
    ctx.globalCompositeOperation = "destination-in";
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x * k, p.y * k) : ctx.moveTo(p.x * k, p.y * k)));
    ctx.closePath();
    ctx.fill();
    return new Promise((res) => c.toBlob(res, "image/png"));
  }

  async function confirmImage(file, prevPoints = null) {
    if (!file.type.startsWith("image/")) return toast("That file is not an image.", "error");
    let loaded;
    try {
      loaded = await loadImage(file);
    } catch (e) {
      return toast(e.message, "error");
    }
    const { img, url } = loaded;
    let pts = prevPoints ? prevPoints.slice() : [];
    let drawing = false;

    const m = openModal(
      `<h3>${icon("eye")} Outline the inner eyelid</h3>
       <p style="font-size:.92rem">Trace around the <b>pink inner lining of the lower eyelid</b> with your finger or mouse. Leave out the white of the eye, the iris and the skin.</p>
       <div class="lasso-wrap"><canvas class="lasso"></canvas><div class="lasso-hint">Draw around the pink area</div></div>
       <div class="modal-actions">
         <button class="btn btn-ghost" data-act="cancel">Choose another</button>
         <button class="btn btn-ghost" data-act="clear">Redraw</button>
         <button class="btn btn-ghost" data-act="whole" title="Only if the photo is already a close-up of the inner eyelid">Use whole photo</button>
         <button class="btn btn-primary" data-act="ok" disabled>${icon("analytics")} Analyze outlined area</button>
       </div>`,
      { wide: true, onClose: () => URL.revokeObjectURL(url) }
    );
    const canvas = m.querySelector("canvas");
    const hint = m.querySelector(".lasso-hint");
    const okBtn = m.querySelector('[data-act="ok"]');
    const ctx = canvas.getContext("2d");
    let scale = 1;

    const valid = () => pts.length >= 8 && polyArea(pts) >= img.naturalWidth * img.naturalHeight * 0.002;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      hint.classList.toggle("hidden", !!pts.length);
      okBtn.disabled = drawing || !valid();
      if (!pts.length) return;
      const path = new Path2D();
      pts.forEach((p, i) => (i ? path.lineTo(p.x * scale, p.y * scale) : path.moveTo(p.x * scale, p.y * scale)));
      if (!drawing) {
        path.closePath();
        const shade = new Path2D();
        shade.rect(0, 0, canvas.width, canvas.height);
        shade.addPath(path);
        ctx.fillStyle = "rgba(10, 25, 40, 0.55)";
        ctx.fill(shade, "evenodd");
      }
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#ffffff";
      ctx.setLineDash(drawing ? [] : [7, 5]);
      ctx.stroke(path);
      ctx.setLineDash([]);
    };
    const fit = () => {
      const maxW = canvas.parentElement.clientWidth;
      const maxH = Math.max(240, window.innerHeight * 0.58);
      scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      draw();
    };
    const toImg = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: Math.min(img.naturalWidth, Math.max(0, ((e.clientX - r.left) / r.width) * img.naturalWidth)),
        y: Math.min(img.naturalHeight, Math.max(0, ((e.clientY - r.top) / r.height) * img.naturalHeight)),
      };
    };
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      drawing = true;
      pts = [toImg(e)];
      draw();
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drawing) return;
      const p = toImg(e);
      const last = pts[pts.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) * scale >= 2) {
        pts.push(p);
        draw();
      }
    });
    const end = () => {
      if (!drawing) return;
      drawing = false;
      draw();
      if (pts.length && !valid()) toast("That outline is too small. Trace around the whole pink area.", "error");
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    window.addEventListener("resize", fit);
    const prevCleanup = modalCleanup;
    modalCleanup = () => {
      window.removeEventListener("resize", fit);
      if (prevCleanup) prevCleanup();
    };
    requestAnimationFrame(fit);

    m.querySelector('[data-act="cancel"]').onclick = closeModal;
    m.querySelector('[data-act="clear"]').onclick = () => {
      pts = [];
      draw();
    };
    m.querySelector('[data-act="whole"]').onclick = () => {
      closeModal();
      analyze(file, null, null);
    };
    okBtn.onclick = async () => {
      if (!valid()) return;
      okBtn.disabled = true;
      const blob = await maskedPng(img, pts);
      const outline = pts.slice();
      closeModal();
      analyze(file, blob, outline);
    };
  }

  // ---------------------------------------------------------------- analysis pipeline
  async function analyze(file, masked = null, outline = null) {
    const s = getSession();
    const thumb = URL.createObjectURL(masked || file);
    analyzing = true;
    const steps = ["Validating & extracting image features", "Edge AI inference", "Sealing result on the blockchain", "Saving record to this device"];
    app.innerHTML = `
      <div class="analyzing"><div>
        <img class="thumb-sm" src="${thumb}" alt="" />
        <div class="ring-wrap"><div class="ring"></div><div class="ring-icon">${icon("analytics")}</div></div>
        <ul class="steps">${steps.map((t, i) => `<li data-step="${i}"><span class="dot">${i + 1}</span>${t}</li>`).join("")}</ul>
        <p class="muted" style="margin-top:20px">Decentralized system — this takes a few seconds.</p>
      </div></div>`;
    const setStep = (i) =>
      app.querySelectorAll(".steps li").forEach((li, j) => {
        li.classList.toggle("done", j < i);
        li.classList.toggle("active", j === i);
        li.querySelector(".dot").innerHTML = j < i ? "✓" : String(j + 1);
      });

    const finish = () => {
      analyzing = false;
      URL.revokeObjectURL(thumb);
    };

    try {
      // 1 + 2. Validation gate and inference (single backend call)
      setStep(0);
      const fd = new FormData();
      if (masked) fd.append("file", masked, "conjunctiva.png");
      else fd.append("file", file, file.name || "photo.jpg");
      const stepTimer = setTimeout(() => setStep(1), 700);
      let pred;
      try {
        pred = await api("/api/predict", { method: "POST", body: fd });
      } finally {
        clearTimeout(stepTimer);
      }

      // 3. Blockchain first
      setStep(2);
      const sync = await api("/api/blockchain_sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: s.patient_id,
          redness_index: pred.redness_index,
          confidence_score: pred.confidence,
          anemia_status: pred.status,
          color_details: pred.color_details,
        }),
      });

      // 4. Keep everything locally (database last)
      setStep(3);
      await store.put({
        tx_id: sync.tx_id,
        patient_id: s.patient_id,
        timestamp: sync.timestamp,
        data_hash: sync.data_hash,
        redness_index: pred.redness_index,
        confidence_score: pred.confidence,
        anemia_status: pred.status,
        color_details: pred.color_details,
        image: file,
        image_type: file.type || "image/jpeg",
        analyzed_image: masked,
        is_synced_to_db: false,
      });
      finish();
      location.hash = `#/result/${encodeURIComponent(sync.tx_id)}`;
    } catch (err) {
      finish();
      if (err.status === 400) showInvalidImage(err.message, file, outline);
      else showConnectionError(err.message);
    }
  }
  function showInvalidImage(detail, file, outline) {
    const m = openModal(
      `<h3 style="color:var(--red)">${icon("eye")} Invalid image</h3>
       <div class="warn-box">${icon("warn")}<span>${
         outline ? "The outlined area doesn't look like conjunctiva tissue." : "The photo you submitted is not a valid photo of the eye conjunctiva."
       }</span></div>
       <p><b>Make sure that:</b></p>
       <ul>
         ${outline ? "<li>Your outline covers <b>only</b> the pink inner eyelid, not the white of the eye or the skin</li>" : "<li>You outline the pink inner eyelid, unless the photo is already a close-up of it</li>"}
         <li>The photo shows the conjunctiva (the inner lining of the lower eyelid)</li>
         <li>It has enough light and isn't too dark</li>
         <li>The camera is focused on the eye area</li>
       </ul>
       ${detail ? `<div class="detail-small">Details: ${esc(detail.replace(/^Error processing image:\s*/, ""))}</div>` : ""}
       <div class="modal-actions">
         <button class="btn btn-ghost" data-act="retry">${icon("camera")} Different photo</button>
         ${file ? `<button class="btn btn-primary" data-act="redo">${icon("eye")} ${outline ? "Redraw outline" : "Outline the eyelid"}</button>` : ""}
       </div>`,
      { dismissable: false }
    );
    m.querySelector('[data-act="retry"]').onclick = () => {
      closeModal();
      route();
    };
    const redo = m.querySelector('[data-act="redo"]');
    if (redo)
      redo.onclick = () => {
        closeModal();
        route();
        confirmImage(file, outline);
      };
  }

  function showConnectionError(msg) {
    const m = openModal(
      `<h3 style="color:var(--red)">${icon("error")} Connection error</h3>
       <p>Make sure the API server and the blockchain node are both running.</p>
       <div class="detail-small">${esc(msg)}</div>
       <div class="modal-actions">
         <button class="btn btn-ghost" data-act="settings">${icon("settings")} Server settings</button>
         <button class="btn btn-danger" data-act="back">Back</button>
       </div>`,
      { dismissable: false }
    );
    m.querySelector('[data-act="back"]').onclick = () => {
      closeModal();
      route();
    };
    m.querySelector('[data-act="settings"]').onclick = () => {
      closeModal();
      route();
      showSettings();
    };
  }

  // ---------------------------------------------------------------- views: result
  let objectUrls = [];
  const trackUrl = (blob) => {
    const u = URL.createObjectURL(blob);
    objectUrls.push(u);
    return u;
  };
  const releaseUrls = () => {
    objectUrls.forEach(URL.revokeObjectURL);
    objectUrls = [];
  };

  async function renderResult(txId) {
    const rec = await store.get(txId).catch(() => null);
    const s = getSession();
    if (!rec || rec.patient_id !== s.patient_id) {
      app.innerHTML = `<div class="empty"><div class="big">${icon("info")}</div><p>That screening isn't stored in this browser.</p><a class="btn btn-outline" href="#/history">Go to history</a></div>`;
      return;
    }
    const isAnemia = rec.anemia_status === "Anemia";
    const conf = Number(rec.confidence_score) * 100;
    const c = parseColors(rec.color_details);
    const imgUrl = rec.image ? trackUrl(rec.image) : "";
    const swatch = c ? `rgb(${Math.round(c.R)}, ${Math.round(c.G)}, ${Math.round(c.B)})` : null;

    app.innerHTML = `
      <div class="result-top">
        <div>
          <h1 class="page-title">AI screening report</h1>
          <p class="page-sub" style="margin:0">${esc(fmtTs(rec.timestamp))}</p>
        </div>
        <a class="btn btn-ghost" href="#/history">${icon("back")} History</a>
      </div>

      <div class="status-card ${isAnemia ? "anemia" : "normal"}">
        <div class="big-ic">${icon(isAnemia ? "warn" : "check")}</div>
        <div class="status-text">${isAnemia ? "ANEMIA RISK" : "NON-ANEMIA"}</div>
        <span class="conf">Confidence score: ${conf.toFixed(1)}%</span>
        <div class="conf-bar"><div style="width:${Math.min(100, Math.max(0, conf)).toFixed(1)}%"></div></div>
      </div>

      <div class="grid-2">
        <div>
          <div class="photo">${imgUrl ? `<img src="${imgUrl}" alt="Conjunctiva photo" />` : `<span class="muted">No image</span>`}
            ${rec.analyzed_image ? `<figure class="analyzed"><img src="${trackUrl(rec.analyzed_image)}" alt="Analyzed region" /><figcaption>Analyzed region</figcaption></figure>` : ""}
          </div>
          <div class="chain-card">
            <h4>${icon("link")} BLOCKCHAIN REFERENCE</h4>
            <div class="label">Transaction ID</div>
            <div class="mono">${esc(rec.tx_id)}</div>
            <div class="label">Sealed SHA-256 hash</div>
            <div class="mono">${esc(rec.data_hash)}</div>
          </div>
        </div>

        <div style="display:grid;gap:22px;align-content:start">
          <div class="card">
            <h3>${icon("analytics")} Optical clinical details</h3>
            <div class="row"><span>Pallor indicator (redness index)</span><b>${num(rec.redness_index, 4)}</b></div>
            ${
              c
                ? `<div class="swatch-line"><div class="swatch" style="background:${swatch}"></div><span class="muted" style="font-size:.85rem">Average conjunctiva colour measured by the model</span></div>
                   <div class="row"><span>Erythema / red component (R)</span><b>${num(c.R)}</b></div>
                   <div class="row"><span>Green pigment (G)</span><b>${num(c.G)}</b></div>
                   <div class="row"><span>Blue pigment (B)</span><b>${num(c.B)}</b></div>
                   <div class="row"><span>Lightness pallor estimate (L*)</span><b>${num(c.L)}</b></div>
                   <div class="row"><span>Red/green chromaticity (a*)</span><b>${num(c.a)}</b></div>
                   <div class="row"><span>Yellow/blue chromaticity (b*)</span><b>${num(c.b)}</b></div>
                   <div class="row"><span>Optical hue (H)</span><b>${num(c.H, 1)}°</b></div>
                   <div class="interp"><b>${icon("info")} AI interpretation</b>${
                     isAnemia
                       ? "Optical analysis shows a lower red component (R) and higher lightness (L*) in the conjunctiva, which visually indicates pallor. Conjunctival pallor is an early clinical sign often associated with anemia. A laboratory test is recommended for a definitive result."
                       : "The conjunctiva colour spectrum is within the optimal redness range and shows no significant visual signs of pallor. Optically, the tissue colour appears within normal limits for an initial screening."
                   }</div>`
                : ""
            }
          </div>

          <div class="card">
            <h3 style="color:var(--green)">${icon("heart")} <span style="color:var(--ink)">Health advice</span></h3>
            <p class="advice">${
              isAnemia
                ? "We detected signs of pallor in your conjunctiva that point toward anemia. Please discuss this screening result with a doctor or health worker soon. Eat more iron-rich foods such as meat, fish, beans and spinach, and take iron supplements if a health professional recommends them."
                : "Your conjunctiva colour looks normal and not pale. Keep up a balanced, nutritious diet, get enough rest and exercise regularly."
            }</p>
          </div>

          <div class="card" id="syncCard"></div>
        </div>
      </div>

      <div style="display:flex;gap:12px;justify-content:center;margin-top:28px;flex-wrap:wrap">
        <a class="btn btn-outline" href="#/home">${icon("home")} Back to home</a>
      </div>
      <p class="disclaimer">AnemoChain is a pre-screening tool, not a diagnosis. Confirm any result with a laboratory haemoglobin test.</p>`;

    const renderSync = () => {
      const card = $("#syncCard");
      if (!card) return;
      card.innerHTML = rec.is_synced_to_db
        ? `<h3>${icon("cloudDone")} Hospital database</h3><p class="synced">${icon("cloudDone")} Saved in the hospital database</p>`
        : `<h3>${icon("upload")} Hospital database</h3>
           <p class="muted" style="margin:0 0 14px;font-size:.9rem;line-height:1.5">This record and photo are stored only in this browser. Send them to the hospital so a clinician can review them and verify them against the blockchain.</p>
           <button class="btn btn-primary" data-act="sync">${icon("upload")} Save to hospital database</button>`;
      const btn = card.querySelector('[data-act="sync"]');
      if (btn)
        btn.onclick = async () => {
          if (await syncRecord(rec)) renderSync();
        };
    };
    renderSync();
  }

  async function syncRecord(rec) {
    const ok = await confirmDialog({
      title: "Confirm synchronization",
      body: "<p>Permanently save this optical medical record and photo to the hospital database?</p>",
      ok: "Yes, save",
      iconName: "upload",
    });
    if (!ok) return false;
    toast("Sending to the hospital database…");
    try {
      const fd = new FormData();
      fd.append("patient_id", rec.patient_id);
      fd.append("redness_index", String(rec.redness_index));
      fd.append("confidence_score", String(rec.confidence_score));
      fd.append("anemia_status", rec.anemia_status);
      fd.append("timestamp", rec.timestamp);
      fd.append("data_hash", rec.data_hash);
      fd.append("blockchain_tx_id", rec.tx_id);
      if (rec.color_details != null)
        fd.append("color_details", typeof rec.color_details === "string" ? rec.color_details : JSON.stringify(rec.color_details));
      const ext = (rec.image_type || "image/jpeg").split("/")[1].replace("jpeg", "jpg").replace(/[^a-z0-9]/gi, "") || "jpg";
      fd.append("file", rec.image, `${rec.tx_id}.${ext}`);
      await api("/api/screenings", { method: "POST", body: fd });
      rec.is_synced_to_db = true;
      await store.put(rec);
      toast("Saved to the hospital database.", "success");
      return true;
    } catch (err) {
      toast(`Failed to send to the hospital: ${err.message}`, "error");
      return false;
    }
  }

  // ---------------------------------------------------------------- views: history
  async function renderHistory() {
    const s = getSession();
    app.innerHTML = `
      <h1 class="page-title">History &amp; synchronization</h1>
      <p class="page-sub">Screenings stored in this browser. Each one is already sealed on the blockchain; send it to the hospital database whenever you're ready.</p>
      <div id="hist" class="history-list"><p class="muted">Loading…</p></div>`;
    const list = await store.byPatient(s.patient_id).catch(() => []);
    const host = $("#hist");
    if (!host) return;
    if (!list.length) {
      host.innerHTML = `<div class="empty"><div class="big">${icon("history")}</div><p>No screenings saved in this browser yet.</p><a class="btn btn-primary" href="#/home">${icon("scan")} Start a screening</a></div>`;
      return;
    }
    host.innerHTML = "";
    for (const rec of list) {
      const isAnemia = rec.anemia_status === "Anemia";
      const el = document.createElement("div");
      el.className = "h-item";
      el.innerHTML = `
        ${rec.image ? `<img src="${trackUrl(rec.image)}" alt="" />` : `<img alt="" />`}
        <div>
          <div class="h-title ${isAnemia ? "anemia" : "normal"}">${icon(isAnemia ? "warn" : "check")} ${isAnemia ? "ANEMIA RISK" : "NON-ANEMIA"}</div>
          <div class="h-meta">${esc(fmtTs(rec.timestamp))} · Confidence ${(Number(rec.confidence_score) * 100).toFixed(1)}%<br/><span class="mono">tx ${esc(rec.tx_id.slice(0, 16))}…</span></div>
        </div>
        <div class="h-actions">
          ${
            rec.is_synced_to_db
              ? `<span class="synced">${icon("cloudDone")} Saved in hospital DB</span>`
              : `<button class="btn btn-primary btn-sm" data-act="sync">${icon("upload")} Save to hospital DB</button>`
          }
          <button class="icon-btn" data-act="del" title="Delete from this browser" style="color:var(--red)">${icon("trash")}</button>
        </div>`;
      el.onclick = (e) => {
        if (e.target.closest("[data-act]")) return;
        location.hash = `#/result/${encodeURIComponent(rec.tx_id)}`;
      };
      const syncBtn = el.querySelector('[data-act="sync"]');
      if (syncBtn)
        syncBtn.onclick = async () => {
          if (await syncRecord(rec)) renderHistory();
        };
      el.querySelector('[data-act="del"]').onclick = async () => {
        const ok = await confirmDialog({
          title: "Delete from this browser",
          body: `<p>Delete this screening from this browser's history?</p><p class="muted" style="font-size:.88rem">${
            rec.is_synced_to_db
              ? "A copy is already saved in the hospital database, and its hash stays on the blockchain."
              : "It has <b>not</b> been saved to the hospital database, so the photo and details will be lost. Its hash stays on the blockchain."
          }</p>`,
          ok: "Yes, delete",
          okClass: "btn-danger",
          iconName: "trash",
        });
        if (!ok) return;
        await store.del(rec.tx_id);
        toast("Screening deleted from this browser.");
        renderHistory();
      };
      host.appendChild(el);
    }
  }

  // ---------------------------------------------------------------- router
  const currentRoute = () => (location.hash.replace(/^#\/?/, "").split("/")[0] || "home");
  function route() {
    if (analyzing) return;
    closeModal();
    releaseUrls();
    const [name, param] = location.hash.replace(/^#\/?/, "").split("/");
    const r = name || "home";
    const signedIn = !!getSession();
    const isAuth = r === "login" || r === "register";
    if (!signedIn && !isAuth) return void (location.hash = "#/login");
    if (signedIn && isAuth) return void (location.hash = "#/home");
    updateShell(r);
    window.scrollTo(0, 0);
    switch (r) {
      case "login": return renderLogin();
      case "register": return renderRegister();
      case "history": return renderHistory();
      case "result": return renderResult(decodeURIComponent(param || ""));
      default: return renderHome();
    }
  }

  hydrateIcons();
  window.addEventListener("hashchange", route);
  route();
})();
