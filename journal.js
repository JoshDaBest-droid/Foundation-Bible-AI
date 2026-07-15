/* Journaling / reflection — local-first storage, matches "local processing
   where possible, no unnecessary data collection" privacy principle. */

function getJournalEntries() {
  return JSON.parse(localStorage.getItem("cornerstone_journal") || "[]");
}
function saveJournalEntries(entries) {
  localStorage.setItem("cornerstone_journal", JSON.stringify(entries));
}

function addJournalEntry(text, linkedRef, type) {
  if (!text || !text.trim()) return;
  const entries = getJournalEntries();
  entries.unshift({
    id: "j" + Date.now(),
    text: text.trim(),
    linkedRef: linkedRef || null,
    type: type || "reflection",
    date: new Date().toISOString(),
  });
  saveJournalEntries(entries);
  renderJournalEntries();
}

function submitJournalEntry() {
  const textarea = document.getElementById("journal-input");
  const refInput = document.getElementById("journal-ref-input");
  addJournalEntry(textarea.value, refInput.value.trim() || null, "reflection");
  textarea.value = "";
  refInput.value = "";
  showToast("Journal entry saved");
}

function deleteJournalEntry(id) {
  const entries = getJournalEntries().filter(e => e.id !== id);
  saveJournalEntries(entries);
  renderJournalEntries();
}

function renderJournalEntries() {
  const el = document.getElementById("journal-list");
  if (!el) return;
  const entries = getJournalEntries();
  if (entries.length === 0) {
    el.innerHTML = `<p style="color:var(--text-muted)">No journal entries yet. Reflections, saved prayers, and notes on verses will appear here — stored only on this device.</p>`;
    return;
  }
  el.innerHTML = entries.map(e => `
    <div class="journal-entry">
      <time>${new Date(e.date).toLocaleString()} ${e.linkedRef ? "· " + e.linkedRef : ""} ${e.type === "prayer" ? "· 🙏 Prayer" : ""}</time>
      <p style="white-space:pre-line">${escapeHtml(e.text)}</p>
      <button class="btn btn-ghost btn-sm" onclick="deleteJournalEntry('${e.id}')">Delete</button>
    </div>`).join("");
}

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}
