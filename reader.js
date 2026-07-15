/* Bible Reader — full 66-book King James Version, offline-first.
   All 31,102 verses ship bundled in kjv-full.js (KJV_DATA), so this reads
   purely from local memory + localStorage. No network required at all. */

let currentBookName = "Psalms";
let currentChapterNum = 23;

function findBook(name) {
  return KJV_DATA.find(b => b.name === name);
}

function populateBookSelect() {
  const sel = document.getElementById("book-select");
  const otGroup = document.createElement("optgroup");
  otGroup.label = "Old Testament";
  const ntGroup = document.createElement("optgroup");
  ntGroup.label = "New Testament";
  KJV_DATA.forEach(b => {
    const opt = document.createElement("option");
    opt.value = b.name; opt.textContent = b.name;
    (b.testament === "OT" ? otGroup : ntGroup).appendChild(opt);
  });
  sel.innerHTML = "";
  sel.appendChild(otGroup);
  sel.appendChild(ntGroup);
}

function populateChapterSelect(bookName, selectedChapter) {
  const sel = document.getElementById("chapter-select");
  const book = findBook(bookName);
  sel.innerHTML = "";
  book.chapters.forEach((_, i) => {
    const opt = document.createElement("option");
    opt.value = i + 1; opt.textContent = `Chapter ${i + 1}`;
    if (i + 1 === selectedChapter) opt.selected = true;
    sel.appendChild(opt);
  });
}

function onBookChange(name) {
  currentBookName = name;
  currentChapterNum = 1;
  populateChapterSelect(name, 1);
  renderChapter();
}
function onChapterChange(num) {
  currentChapterNum = parseInt(num, 10);
  renderChapter();
}

function prevChapter() {
  const book = findBook(currentBookName);
  if (currentChapterNum > 1) {
    currentChapterNum -= 1;
  } else {
    const idx = KJV_DATA.findIndex(b => b.name === currentBookName);
    if (idx > 0) {
      currentBookName = KJV_DATA[idx - 1].name;
      currentChapterNum = findBook(currentBookName).chapters.length;
    } else return;
  }
  syncReaderControls();
  renderChapter();
}
function nextChapter() {
  const book = findBook(currentBookName);
  if (currentChapterNum < book.chapters.length) {
    currentChapterNum += 1;
  } else {
    const idx = KJV_DATA.findIndex(b => b.name === currentBookName);
    if (idx < KJV_DATA.length - 1) {
      currentBookName = KJV_DATA[idx + 1].name;
      currentChapterNum = 1;
    } else return;
  }
  syncReaderControls();
  renderChapter();
}
function syncReaderControls() {
  document.getElementById("book-select").value = currentBookName;
  populateChapterSelect(currentBookName, currentChapterNum);
}

function renderChapter() {
  const book = findBook(currentBookName);
  const verses = book.chapters[currentChapterNum - 1];
  const titleEl = document.getElementById("reader-chapter-title");
  titleEl.textContent = `${book.name} ${currentChapterNum}`;
  const container = document.getElementById("reader-content");
  container.innerHTML = "";
  verses.forEach((text, i) => {
    const verseNum = i + 1;
    const ref = `${book.name} ${currentChapterNum}:${verseNum}`;
    const div = document.createElement("div");
    div.className = "reader-verse verse-block" + (isHighlighted(ref) ? " highlighted" : "");
    div.dataset.ref = ref;
    div.innerHTML = `<span class="vnum">${verseNum}</span>${text}`;
    div.onclick = () => openVerseSheet(ref, text);
    container.appendChild(div);
  });
}

function goToRef(bookName, chapter) {
  currentBookName = bookName;
  currentChapterNum = chapter;
  syncReaderControls();
  renderChapter();
  goToScreen("reader");
  document.getElementById("reader-content").scrollIntoView({ behavior: AppState.reducedMotion ? "auto" : "smooth" });
}

function isHighlighted(ref) {
  return getHighlights().some(h => h.ref === ref);
}
function getHighlights() {
  return JSON.parse(localStorage.getItem("cornerstone_highlights") || "[]");
}
function toggleHighlight(ref, text) {
  let hs = getHighlights();
  const idx = hs.findIndex(h => h.ref === ref);
  if (idx >= 0) { hs.splice(idx, 1); }
  else { hs.push({ ref, text, date: new Date().toISOString() }); }
  localStorage.setItem("cornerstone_highlights", JSON.stringify(hs));
  renderChapter();
  renderHighlightsList();
  showToast(idx >= 0 ? "Highlight removed" : "Verse highlighted");
}

function getBookmarks() {
  return JSON.parse(localStorage.getItem("cornerstone_bookmarks") || "[]");
}
function toggleBookmark(ref, text) {
  let bms = getBookmarks();
  const idx = bms.findIndex(b => b.ref === ref);
  if (idx >= 0) bms.splice(idx, 1);
  else bms.push({ ref, text, date: new Date().toISOString() });
  localStorage.setItem("cornerstone_bookmarks", JSON.stringify(bms));
  renderHighlightsList();
  showToast(idx >= 0 ? "Bookmark removed" : "Bookmarked");
}

function renderHighlightsList() {
  const el = document.getElementById("highlights-list");
  if (!el) return;
  const hs = getHighlights();
  const bms = getBookmarks();
  el.innerHTML = "";
  if (hs.length === 0 && bms.length === 0) {
    el.innerHTML = `<p style="color:var(--text-muted)">No highlights or bookmarks yet — tap any verse while reading to save one.</p>`;
    return;
  }
  bms.forEach(b => {
    const d = document.createElement("div");
    d.className = "journal-entry";
    d.innerHTML = `<div class="verse-ref"><span class="badge">Bookmark</span> ${b.ref}</div><div>${escapeHtml(b.text)}</div>`;
    d.querySelector(".verse-ref").onclick = () => openVerseSheet(b.ref, b.text);
    d.querySelector(".verse-ref").style.cursor = "pointer";
    el.appendChild(d);
  });
  hs.forEach(h => {
    const d = document.createElement("div");
    d.className = "journal-entry";
    d.innerHTML = `<div class="verse-ref"><span class="badge">Highlight</span> ${h.ref}</div><div>${escapeHtml(h.text)}</div>`;
    d.querySelector(".verse-ref").onclick = () => openVerseSheet(h.ref, h.text);
    d.querySelector(".verse-ref").style.cursor = "pointer";
    el.appendChild(d);
  });
}

// ---- Verse detail bottom sheet ----
let activeSheetRef = null;

function openVerseSheet(ref, fallbackText) {
  activeSheetRef = ref;
  const v = VERSES.find(x => x.ref === ref);
  const text = (v && v.text) || fallbackText || lookupKJVVerse(ref) || "(verse text unavailable)";
  document.getElementById("sheet-ref").textContent = ref;
  document.getElementById("sheet-text").textContent = text;

  const cross = CROSS_REFS[ref] || [];
  document.getElementById("sheet-crossrefs").innerHTML = cross.length
    ? cross.map(r => `<div class="verse-card" onclick="openVerseSheet('${r}')"><div class="verse-ref">${r}</div><div>${lookupKJVVerse(r) || ""}</div></div>`).join("")
    : `<p style="color:var(--text-muted)">No cross-references indexed for this verse in the demo corpus.</p>`;

  const commentary = COMMENTARY[ref];
  document.getElementById("sheet-commentary").innerHTML = commentary
    ? `<p>${commentary}</p>`
    : `<p style="color:var(--text-muted)">No commentary indexed for this verse in the demo corpus yet.</p>`;

  const aiPane = document.getElementById("sheet-ai");
  aiPane.innerHTML = `<button class="btn btn-primary btn-sm" onclick="generateVerseInsight('${ref}', \`${text.replace(/`/g,"'")}\`)">Ask AI to explain this verse</button><div id="sheet-ai-output" style="margin-top:12px;"></div>`;

  document.getElementById("sheet-overlay").classList.add("open");
  switchSheetTab("crossrefs");
}

/* AI Insight explains a verse using only the Bible itself — the verses
   immediately surrounding it in its chapter, plus any cross-referenced
   passages — rather than injecting outside commentary or opinion. That
   external commentary still exists, but only in the separate, clearly
   labeled "Commentary" tab. */
function generateVerseInsight(ref, text) {
  const out = document.getElementById("sheet-ai-output");
  out.innerHTML = `<div class="typing-dots"><span></span><span></span><span></span></div>`;
  setTimeout(() => {
    const { context, cross } = getBibleOnlyExplanation(ref);

    let html = `<div class="card" style="margin:0;background:var(--bg-sunken)">`;
    if (context.length) {
      html += `<p style="margin-top:0">Read in its immediate context:</p>`;
      context.forEach(c => {
        html += `<div class="verse-card" onclick="openVerseSheet('${c.ref}')"><div class="verse-ref">${c.ref}</div><div>${c.text}</div></div>`;
      });
    }
    if (cross.length) {
      html += `<p>Related passages elsewhere in scripture:</p>`;
      cross.forEach(c => {
        html += `<div class="verse-card" onclick="openVerseSheet('${c.ref}')"><div class="verse-ref">${c.ref}</div><div>${c.text}</div></div>`;
      });
    }
    if (!context.length && !cross.length) {
      html += `<p style="margin:0">No further Bible context is indexed for this verse yet — try reading the rest of the chapter.</p>`;
    }
    html += `<div class="disclaimer">${DISCLAIMER_TEXT}</div></div>`;
    out.innerHTML = html;
  }, 500);
}

function switchSheetTab(tab) {
  document.querySelectorAll(".sheet-tab").forEach(el => el.classList.toggle("active", el.dataset.tab === tab));
  document.querySelectorAll(".sheet-panel").forEach(el => el.classList.toggle("active", el.id === `sheet-panel-${tab}`));
}

function closeSheet() {
  document.getElementById("sheet-overlay").classList.remove("open");
}

function sheetHighlight() {
  const text = document.getElementById("sheet-text").textContent;
  toggleHighlight(activeSheetRef, text);
}
function sheetBookmark() {
  const text = document.getElementById("sheet-text").textContent;
  toggleBookmark(activeSheetRef, text);
}
function sheetShare() {
  const text = document.getElementById("sheet-text").textContent;
  const shareText = `"${text}" — ${activeSheetRef} (KJV, via Foundation Bible Chat)`;
  if (navigator.clipboard) navigator.clipboard.writeText(shareText).catch(()=>{});
  showToast("Verse copied — ready to share");
}

// ---- Search (full offline KJV — all 66 books) ----
function searchBible() {
  const q = document.getElementById("search-input").value.trim().toLowerCase();
  const results = document.getElementById("search-results");
  if (!q) { results.innerHTML = ""; return; }

  // Reference lookup first, e.g. "John 3:16" or "Psalm 23"
  const refMatch = lookupKJVVerse(q.replace(/\b\w/g, c => c.toUpperCase()));
  const matches = [];
  if (refMatch) {
    matches.push({ ref: q.replace(/\b\w/g, c => c.toUpperCase()), text: refMatch });
  }

  const MAX_RESULTS = 40;
  outer:
  for (const book of KJV_DATA) {
    for (let ci = 0; ci < book.chapters.length; ci++) {
      const chapter = book.chapters[ci];
      for (let vi = 0; vi < chapter.length; vi++) {
        if (chapter[vi].toLowerCase().includes(q)) {
          matches.push({ ref: `${book.name} ${ci + 1}:${vi + 1}`, text: chapter[vi] });
          if (matches.length >= MAX_RESULTS) break outer;
        }
      }
    }
  }

  results.innerHTML = matches.length
    ? matches.map(v => `<div class="verse-card" onclick="openVerseSheet('${v.ref}')"><div class="verse-ref">${v.ref}</div><div>${v.text}</div></div>`).join("") +
      (matches.length >= MAX_RESULTS ? `<p style="color:var(--text-muted);font-size:0.8rem">Showing first ${MAX_RESULTS} matches — refine your search for more precise results.</p>` : "")
    : `<p style="color:var(--text-muted)">No matches for "${escapeHtml(q)}" in the KJV text.</p>`;
}
