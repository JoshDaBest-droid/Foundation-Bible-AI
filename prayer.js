/* Prayer — fully private. A Personalized Verse Generator (topic -> a random
   related Bible verse, nothing else) + your own written prayers, saved
   only to this device. No public feed, no other users. */

// Same 5 topics as before — now used to pick a verse, not build a prayer.
const VERSE_GENERATOR_POOLS = {
  anxious: ["Philippians 4:6", "Philippians 4:7", "Matthew 6:26", "Matthew 6:34", "Psalm 46:1", "Isaiah 41:10"],
  grieving: ["Psalm 23:4", "Psalm 34:18", "Matthew 11:28", "Romans 8:28", "Jeremiah 29:11"],
  doubting: ["James 1:5", "Proverbs 3:5", "Proverbs 3:6", "Romans 8:28"],
  grateful: ["Philippians 4:8", "Psalm 139:14", "Galatians 5:22", "1 Corinthians 13:4"],
  purpose: ["Jeremiah 29:11", "Romans 8:28", "Proverbs 3:5", "Proverbs 3:6", "Psalm 139:14", "Genesis 1:1"],
};

function generateVerse() {
  const moodSel = document.getElementById("prayer-mood-select").value;
  const pool = VERSE_GENERATOR_POOLS[moodSel] || ["Jeremiah 29:11", "Romans 8:28"];
  const ref = pool[Math.floor(Math.random() * pool.length)];
  const v = VERSES.find(x => x.ref === ref) || VERSES[0];
  document.getElementById("prayer-output").innerHTML = `<div class="card">
      <div class="verse-ref" style="cursor:pointer" onclick="openVerseSheet('${v.ref}', \`${v.text.replace(/`/g,"'")}\`)">${v.ref}</div>
      <p class="verse-block" style="margin:8px 0 0">${v.text}</p>
      <div class="pill-row" style="margin-top:12px">
        <button class="pill" onclick="generateVerse()">🔄 Generate another</button>
      </div>
    </div>`;
}

// ---- Private prayer log (local-only, never synced or shared) ----
function getMyPrayers() {
  return JSON.parse(localStorage.getItem("cornerstone_prayers") || "[]");
}
function saveMyPrayers(list) {
  localStorage.setItem("cornerstone_prayers", JSON.stringify(list));
}
function addPrayerEntry(text, type) {
  if (!text || !text.trim()) return;
  const list = getMyPrayers();
  list.unshift({ id: "pr" + Date.now(), text: text.trim(), type, date: new Date().toISOString() });
  saveMyPrayers(list);
  renderMyPrayers();
}
function submitOwnPrayer() {
  const textarea = document.getElementById("own-prayer-input");
  addPrayerEntry(textarea.value, "written");
  textarea.value = "";
  showToast("Prayer saved privately");
}
function deletePrayerEntry(id) {
  saveMyPrayers(getMyPrayers().filter(p => p.id !== id));
  renderMyPrayers();
}

function renderMyPrayers() {
  const el = document.getElementById("my-prayers-list");
  if (!el) return;
  const list = getMyPrayers();
  if (list.length === 0) {
    el.innerHTML = `<p style="color:var(--text-muted)">No saved prayers yet. Write one above — it stays private to you.</p>`;
    return;
  }
  el.innerHTML = list.map(p => `
    <div class="journal-entry">
      <time>${new Date(p.date).toLocaleString()} · ${p.type === "ai" ? "✨ AI-generated" : "✍️ Your words"}</time>
      <p style="white-space:pre-line">${escapeHtml(p.text)}</p>
      <button class="btn btn-ghost btn-sm" onclick="deletePrayerEntry('${p.id}')">Delete</button>
    </div>`).join("");
}
