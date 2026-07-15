/* Foundation Bible Chat — main app controller: routing, theming, accessibility,
   and wiring the feature modules together. Loads last, after all data/feature
   scripts, so it can safely reference everything they define. */

const AppState = {
  screen: "home",
  chatVoice: "pastoral",
  theme: localStorage.getItem("cornerstone_theme") || "nature",
  mode: localStorage.getItem("cornerstone_mode") || "light",
  textScale: parseFloat(localStorage.getItem("cornerstone_textscale") || "1"),
  contrast: localStorage.getItem("cornerstone_contrast") === "true",
  reducedMotion: localStorage.getItem("cornerstone_motion") === "true",
};

const NAV_ITEMS = [
  { id: "home", label: "Home" },
  { id: "reader", label: "Bible" },
  { id: "chat", label: "Ask AI" },
  { id: "prayer", label: "Prayer" },
  { id: "journal", label: "Journal" },
  { id: "plans", label: "Plans" },
];

const THEME_SWATCHES = [
  { id: "nature", label: "Nature", color: "#6f8a5f" },
  { id: "minimalist", label: "Minimal", color: "#1a1a1a" },
  { id: "classical", label: "Classical", color: "#9c6b2e" },
];

function goToScreen(id) {
  AppState.screen = id;
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === `screen-${id}`));
  document.querySelectorAll(".nav-item").forEach(n => n.classList.toggle("active", n.dataset.screen === id));
  window.scrollTo({ top: 0, behavior: AppState.reducedMotion ? "auto" : "smooth" });
}

function renderNav() {
  const buildItem = item => {
    const btn = document.createElement("button");
    btn.className = "nav-item";
    btn.dataset.screen = item.id;
    btn.textContent = item.label;
    btn.onclick = () => goToScreen(item.id);
    return btn;
  };
  const navList = document.getElementById("nav-list");
  const mobileList = document.getElementById("mobile-nav-list");
  NAV_ITEMS.forEach(item => {
    navList.appendChild(buildItem(item));
    mobileList.appendChild(buildItem(item));
  });
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove("show"), 2200);
}

// ---- Theming ----
function setTheme(theme) {
  AppState.theme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("cornerstone_theme", theme);
  renderThemeSwatches();
}
function setMode(mode) {
  AppState.mode = mode;
  document.documentElement.setAttribute("data-mode", mode);
  localStorage.setItem("cornerstone_mode", mode);
}
function renderThemeSwatches() {
  const row = document.getElementById("theme-swatch-row");
  row.innerHTML = THEME_SWATCHES.map(t => `
    <div class="theme-swatch ${AppState.theme === t.id ? "selected" : ""}" style="background:${t.color};color:white" onclick="setTheme('${t.id}')">${t.label}</div>
  `).join("");
}

// ---- Accessibility ----
function setTextScale(val) {
  AppState.textScale = parseFloat(val);
  document.body.style.setProperty("--text-scale", val);
  localStorage.setItem("cornerstone_textscale", val);
}
function setContrast(on) {
  AppState.contrast = on;
  document.documentElement.setAttribute("data-contrast", on ? "high" : "normal");
  localStorage.setItem("cornerstone_contrast", on);
}
function setReducedMotion(on) {
  AppState.reducedMotion = on;
  document.documentElement.setAttribute("data-motion", on ? "reduced" : "normal");
  localStorage.setItem("cornerstone_motion", on);
}
function setLowBandwidth(on) {
  showToast(on ? "Low-bandwidth mode on" : "Low-bandwidth mode off");
}
function setLanguageDir(dir) {
  document.documentElement.setAttribute("dir", dir);
  showToast(dir === "rtl" ? "Previewing RTL layout" : "LTR layout restored");
}

// ---- Home screen population ----
function renderHome() {
  const quote = getTodaysHomeQuote();
  document.getElementById("home-quote-text").textContent = quote.text;
  document.getElementById("home-quote-ref").textContent = quote.ref;

  const devo = getTodaysDevotional();
  document.getElementById("home-verse-text").textContent = `"${devo.verseText}"`;
  document.getElementById("home-verse-ref").textContent = devo.verseRef;
  document.getElementById("home-devo-title").textContent = devo.title;
  document.getElementById("home-devo-body").textContent = devo.body;
  document.getElementById("widget-preview-text").textContent = `"${devo.verseText}"`;
  document.getElementById("widget-preview-ref").textContent = devo.verseRef;
  document.getElementById("home-date").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

function sheetShareHomeVerse() {
  const ref = document.getElementById("home-verse-ref").textContent;
  openVerseSheet(ref);
}

function readTodaysVerseInContext() {
  const ref = document.getElementById("home-verse-ref").textContent;
  const p = parseRef(ref);
  if (p) goToRef(p.book, p.chapter);
  else goToScreen("reader");
}

// ---- Voice selector (Chat screen) ----
function renderVoiceSelector() {
  const el = document.getElementById("voice-selector");
  el.innerHTML = Object.entries(VOICES).map(([key, v]) =>
    `<button class="pill voice-pill ${key === AppState.chatVoice ? "active" : ""}" data-voice="${key}" onclick="setChatVoice('${key}')" title="${v.desc}">${v.label}</button>`).join("");
}

function seedChatWelcome() {
  const messages = document.getElementById("chat-messages");
  messages.appendChild(renderChatMessage("ai", {
    text: "Peace to you. Ask me about a verse, a passage, or a struggle you're facing — I'll answer from scripture, with citations you can tap, every time.",
    citations: [], voice: AppState.chatVoice, isCrisis: false,
  }));
}

// ---- Privacy ----
function clearAllLocalData() {
  if (!confirm("This clears all journal entries, highlights, bookmarks, plan progress, and saved prayers stored on this device. Continue?")) return;
  ["cornerstone_highlights","cornerstone_bookmarks","cornerstone_journal","cornerstone_plan_progress","cornerstone_prayers"].forEach(k => localStorage.removeItem(k));
  showToast("Local data cleared");
  location.reload();
}

// ---- Init ----
function initApp() {
  document.documentElement.setAttribute("data-theme", AppState.theme);
  document.documentElement.setAttribute("data-mode", AppState.mode);
  document.documentElement.setAttribute("data-contrast", AppState.contrast ? "high" : "normal");
  document.documentElement.setAttribute("data-motion", AppState.reducedMotion ? "reduced" : "normal");
  document.body.style.setProperty("--text-scale", AppState.textScale);

  renderNav();
  renderHome();

  populateBookSelect();
  document.getElementById("book-select").value = currentBookName;
  populateChapterSelect(currentBookName, currentChapterNum);
  renderChapter();

  renderVoiceSelector();
  seedChatWelcome();
  renderPlansList();
  renderMyPrayers();
  renderJournalEntries();
  renderHighlightsList();
  renderThemeSwatches();

  document.getElementById("dark-mode-toggle").checked = AppState.mode === "dark";
  document.getElementById("contrast-toggle").checked = AppState.contrast;
  document.getElementById("motion-toggle").checked = AppState.reducedMotion;
  document.getElementById("text-size-slider").value = AppState.textScale;

  goToScreen("home");
}

document.addEventListener("DOMContentLoaded", initApp);
