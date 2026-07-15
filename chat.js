/* AI Chat — grounded, multi-voice.
   This prototype simulates the production RAG pipeline described in the spec:
   retrieve relevant scripture locally -> constrain generation to those verses
   -> verify every reply carries a real citation -> attach pastoral disclaimer.
   In production, step 3 calls the Claude API with the retrieved passages as
   grounding context; here it's a deterministic template so the demo runs
   fully offline with zero API keys.

   Retrieval draws on the ENTIRE offline KJV (all 31,102 verses in
   KJV_DATA), not just the small hand-tagged set — so the AI can cite any
   verse in the Bible relevant to what's asked, in this priority order:
     1. A direct reference the user typed (e.g. "explain John 3:16")
     2. Hand-verified topical matches (VERSES, for common life topics —
        kept because their context/tags are curated, not guessed)
     3. Free-text search across all 66 books for anything the curated set
        doesn't cover (specific people, places, doctrines, commands, etc.)
     4. A safe default if literally nothing matches, so a response never
        goes out without a citation. */

const VOICES = {
  pastoral: { label: "Pastoral", desc: "Warm, shepherding, personal" },
  scholarly: { label: "Scholarly", desc: "Historical & textual context" },
  devotional: { label: "Devotional", desc: "Reflective, quiet, contemplative" },
  wwjd: { label: "WWJD", desc: "Through the words & example of Jesus" },
};

const CRISIS_KEYWORDS = [
  "suicide", "kill myself", "end my life", "want to die", "self harm", "self-harm",
  "hurting myself", "no reason to live"
];

const KEYWORD_TO_TAG = {
  anxious: "anxious", anxiety: "anxious", worried: "anxious", worry: "anxious", stressed: "anxious", stress: "anxious", nervous: "anxious", overwhelmed: "overwhelmed",
  afraid: "fear", scared: "fear", fear: "fear", terrified: "fear",
  sad: "grieving", grief: "grieving", grieving: "grieving", loss: "grieving", died: "grieving", death: "grieving", mourning: "grieving",
  doubt: "doubt", doubting: "doubt", unsure: "doubt", questioning: "doubt", faith: "doubt",
  purpose: "purpose", meaning: "purpose", lost: "purpose", direction: "purpose", career: "purpose", job: "purpose", work: "purpose",
  love: "love", relationship: "relationships", relationships: "relationships", marriage: "relationships", dating: "relationships", friend: "relationships",
  peace: "peace", calm: "peace", rest: "rest", tired: "rest", exhausted: "rest", burned: "burden", burnt: "burden",
  hope: "hope", future: "future", uncertain: "future",
  grateful: "gratitude", thankful: "gratitude", gratitude: "gratitude", blessing: "gratitude",
  trust: "trust", decision: "decisions", decisions: "decisions", choice: "decisions", guidance: "guidance",
  joy: "joy", happy: "joy", identity: "identity", worth: "worth", enough: "worth", value: "worth",
  patience: "patience", angry: "patience", anger: "patience",
};

function extractTags(message) {
  const lower = message.toLowerCase();
  const tags = new Set();
  for (const [kw, tag] of Object.entries(KEYWORD_TO_TAG)) {
    if (lower.includes(kw)) tags.add(tag);
  }
  return tags;
}

// ---- Direct "Book Chapter:Verse" detection, e.g. "explain John 3:16" ----
// Matched against a known-book alternation (not a generic word-grab) so
// filler words like "explain" can never get swallowed into the book name.
const BOOK_ALIASES = (() => {
  const map = {};
  KJV_DATA.forEach(b => {
    map[b.name.toLowerCase()] = b.name;
    map[b.abbr.toLowerCase()] = b.name;
  });
  map["psalm"] = "Psalms";
  map["song of songs"] = "Song of Solomon";
  map["songs"] = "Song of Solomon";
  map["revelations"] = "Revelation";
  return map;
})();
const REF_REGEX = new RegExp(
  "\\b(" + Object.keys(BOOK_ALIASES)
    .sort((a, b) => b.length - a.length)
    .map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|") + ")\\s+(\\d{1,3}):(\\d{1,3})",
  "i"
);

function detectDirectReference(message) {
  const m = message.match(REF_REGEX);
  if (!m) return null;
  const bookName = BOOK_ALIASES[m[1].trim().toLowerCase()];
  if (!bookName) return null;
  const ref = `${bookName} ${parseInt(m[2], 10)}:${parseInt(m[3], 10)}`;
  const text = lookupKJVVerse(ref);
  return text ? { ref, text } : null;
}

// ---- Free-text search across the complete KJV (all 66 books, 31,102 verses) ----
const STOPWORDS = new Set(["the","and","for","are","was","not","but","you","him","her","his","its","who","why","how","get","got","just","feel","feels","feeling","that","this","with","from","have","has","had","what","when","where","which","can","will","would","should","could","about","really","very","much","some","any","all","because","been","being","them","they","their","we're","i'm","its","into","than","then","also","does","did","doing","your","yours","mine","our","ours",
  // Bible-chat meta-words: near-universal in this context, so they'd otherwise
  // drown out the actual topic (e.g. "scripture" matching every verse that
  // happens to contain the word "scripture" itself).
  "bible","scripture","scriptures","verse","verses","says","say","said","tell","telling","mean","means","meaning","explain","explains","think","thinks","know","knows","god","jesus","christ","lord"]);

function significantWords(message) {
  return message.toLowerCase().replace(/[^a-z0-9'\s]/g, " ").split(/\s+/)
    .filter(w => w.length >= 3 && !STOPWORDS.has(w));
}

// Cheap stemming so "tithing"/"tithes"/"tithe" or "healing"/"healed" still
// find each other in a literal KJV text search (no real stemmer needed —
// just strip common suffixes down to a safe minimum root length).
function wordStem(w) {
  if (w.length > 6 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 5 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 5 && w.endsWith("es")) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

function freeTextSearch(message, excludeRefs, limit) {
  const words = significantWords(message);
  if (!words.length || limit <= 0) return [];
  const stems = words.map(wordStem);
  const results = [];
  for (const book of KJV_DATA) {
    for (let ci = 0; ci < book.chapters.length; ci++) {
      const chapter = book.chapters[ci];
      for (let vi = 0; vi < chapter.length; vi++) {
        const text = chapter[vi];
        const lower = text.toLowerCase();
        let score = 0;
        for (let wi = 0; wi < words.length; wi++) {
          if (lower.includes(words[wi])) score += 1;
          else if (stems[wi] !== words[wi] && lower.includes(stems[wi])) score += 0.5;
        }
        if (score > 0) {
          const ref = `${book.name} ${ci + 1}:${vi + 1}`;
          if (!excludeRefs.has(ref)) results.push({ ref, text, score, len: text.length });
        }
      }
    }
  }
  // prefer verses matching more of the user's words, then shorter/cleaner verses
  results.sort((a, b) => b.score - a.score || a.len - b.len);
  return results.slice(0, limit);
}

function retrieveVerses(message, topK = 3) {
  const results = [];
  const usedRefs = new Set();

  // 1. A specific verse the user named directly
  const direct = detectDirectReference(message);
  if (direct) { results.push(direct); usedRefs.add(direct.ref); }

  // 2. Curated, hand-verified topical matches for common life questions
  const tags = extractTags(message);
  if (tags.size > 0 && results.length < topK) {
    const scored = VERSES
      .map(v => ({ v, score: v.tags.filter(t => tags.has(t)).length }))
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score);
    for (const { v } of scored) {
      if (results.length >= topK) break;
      if (!usedRefs.has(v.ref)) { results.push({ ref: v.ref, text: v.text }); usedRefs.add(v.ref); }
    }
  }

  // 3. Fill any remaining slots from the full 31,102-verse KJV corpus
  if (results.length < topK) {
    freeTextSearch(message, usedRefs, topK - results.length).forEach(r => {
      results.push({ ref: r.ref, text: r.text });
      usedRefs.add(r.ref);
    });
  }

  // 4. Never answer with zero citations — fall back to broad, safe defaults
  if (results.length === 0) {
    VERSES.filter(v => v.tags.includes("purpose") || v.tags.includes("hope"))
      .slice(0, topK).forEach(v => results.push({ ref: v.ref, text: v.text }));
  }

  return results.slice(0, topK);
}

function isCrisisMessage(message) {
  const lower = message.toLowerCase();
  return CRISIS_KEYWORDS.some(kw => lower.includes(kw));
}

function crisisResponse() {
  return {
    text: `I'm really glad you told me this instead of carrying it alone. I'm an AI companion, not equipped to walk through a crisis like this with you — but real, immediate help is available right now:\n\n` +
      `• US: call or text 988 (Suicide & Crisis Lifeline)\n` +
      `• International: findahelpline.com\n\n` +
      `You are not too much, and this pain is not the end of your story. "The Lord is near to the brokenhearted, and saves those who are crushed in spirit." — Psalm 34:18\n\n` +
      `Please reach out to one of those resources, or a trusted person near you, right now — and consider telling your pastor or a counselor too.`,
    citations: ["Psalm 34:18"],
    voice: "pastoral",
    isCrisis: true,
  };
}

/* Every template's job is to explain/apply scripture — never to invent
   advice, opinions, or coaching that isn't directly anchored to the cited
   verse(s). Each one must always weave in every retrieved verse text + ref.
   "Context" (scholarly voice) means more Bible — the verses immediately
   surrounding the primary citation, pulled live from the full KJV — never
   outside commentary or invented interpretation. */
const VOICE_TEMPLATES = {
  pastoral: (verses, topicPhrase) =>
    `Scripture speaks directly to ${topicPhrase}. ${verses.map(v => `"${v.text}" (${v.ref})`).join(" ")} ` +
    `Hold onto God's own words here rather than a feeling — his word doesn't change even when circumstances do.`,
  scholarly: (verses, topicPhrase) => {
    const primary = verses[0];
    const context = primary ? getBibleOnlyExplanation(primary.ref).context : [];
    const contextStr = context.length
      ? ` For immediate context, the same chapter also says: ${context.map(c => `"${c.text}" (${c.ref})`).join(" ")}`
      : "";
    return `Here is what scripture says about ${topicPhrase}: ${verses.map(v => `${v.ref} — "${v.text}"`).join(" | ")}` + contextStr;
  },
  devotional: (verses, topicPhrase) =>
    `Sit quietly with God's word on ${topicPhrase}: "${verses[0]?.text}" (${verses[0]?.ref}). ` +
    `Let this verse be true before you feel it's true. ${verses.slice(1).map(v => `Also sit with: "${v.text}" (${v.ref})`).join(" ")}`,
  wwjd: (verses, topicPhrase) =>
    `Scripture shows how Jesus responded to ${topicPhrase}: ${verses.map(v => `"${v.text}" (${v.ref})`).join(" ")} ` +
    `Following his example means bringing this honestly to God in prayer, the way he taught and modeled throughout his own ministry.`,
};

function guessTopicPhrase(tags) {
  const arr = Array.from(tags);
  if (arr.length === 0) return "what you're going through";
  return arr.slice(0, 2).join(" and ");
}

// ---- Mood-based scripture journeys, created conversationally in chat ----
// (there's no separate "journeys" screen — just ask, e.g. "can you make me
// a journey for feeling anxious?")
const TAG_TO_JOURNEY_MOOD = { anxious: "anxious", fear: "anxious", grieving: "grieving", doubt: "doubting", gratitude: "grateful", joy: "joyful", overwhelmed: "overwhelmed" };

function isJourneyRequest(message) {
  return /\bjourneys?\b/i.test(message);
}

function generateJourneyResponse(message) {
  const tags = extractTags(message);
  let moodKey = null;
  for (const t of tags) { if (TAG_TO_JOURNEY_MOOD[t]) { moodKey = TAG_TO_JOURNEY_MOOD[t]; break; } }

  let verses, moodLabel;
  if (moodKey && JOURNEY_MOODS[moodKey]) {
    const journey = JOURNEY_MOODS[moodKey];
    moodLabel = `feeling ${journey.label.toLowerCase()}`;
    verses = journey.refs
      .map(ref => VERSES.find(x => x.ref === ref))
      .filter(Boolean)
      .map(v => ({ ref: v.ref, text: v.text }));
  } else {
    moodLabel = "where you are right now";
    verses = retrieveVerses(message, 5);
  }

  const dayLines = verses.map((v, i) => `Day ${i + 1} — ${v.ref}\n"${v.text}"`).join("\n\n");
  const text = `Here's a short scripture journey for ${moodLabel}. Read one entry a day and let it sit with you before moving to the next:\n\n${dayLines}\n\n` +
    `Want a different one? Just ask — e.g. "make me a journey for feeling grateful."`;
  return { text, citations: verses.map(v => v.ref), voice: AppState.chatVoice, isCrisis: false };
}

function generateAIResponse(message) {
  if (isCrisisMessage(message)) return crisisResponse();
  if (isJourneyRequest(message)) return generateJourneyResponse(message);
  const voice = AppState.chatVoice;
  const tags = extractTags(message);
  const verses = retrieveVerses(message);
  const topicPhrase = guessTopicPhrase(tags);
  const text = VOICE_TEMPLATES[voice](verses, topicPhrase);
  return { text, citations: verses.map(v => v.ref), voice, isCrisis: false };
}

const DISCLAIMER_TEXT = "Foundation's AI is a study companion, not a replacement for your pastor, therapist, or church community — especially for anything serious. Please talk to them too.";

function renderChatMessage(role, content) {
  const wrap = document.createElement("div");
  wrap.className = `msg ${role}`;
  if (role === "ai") {
    const tag = document.createElement("div");
    tag.className = "msg-voice-tag";
    tag.textContent = `${VOICES[content.voice].label} voice`;
    wrap.appendChild(tag);
  }
  const body = document.createElement("div");
  body.style.whiteSpace = "pre-line";
  body.textContent = role === "user" ? content : content.text;
  wrap.appendChild(body);

  if (role === "ai" && content.citations && content.citations.length) {
    content.citations.forEach(ref => {
      const v = VERSES.find(x => x.ref === ref);
      const text = (v && v.text) || lookupKJVVerse(ref);
      if (!text) return;
      const card = document.createElement("div");
      card.className = "verse-card";
      card.innerHTML = `<div class="verse-ref">${ref}</div><div>${text}</div>`;
      card.onclick = () => openVerseSheet(ref, text);
      wrap.appendChild(card);
    });
  }
  return wrap;
}

function sendChatMessage() {
  const input = document.getElementById("chat-input");
  const message = input.value.trim();
  if (!message) return;
  const messages = document.getElementById("chat-messages");
  messages.appendChild(renderChatMessage("user", message));
  input.value = "";
  messages.scrollTop = messages.scrollHeight;

  const typing = document.createElement("div");
  typing.className = "msg ai";
  typing.innerHTML = `<div class="typing-dots"><span></span><span></span><span></span></div>`;
  messages.appendChild(typing);
  messages.scrollTop = messages.scrollHeight;

  setTimeout(() => {
    typing.remove();
    const response = generateAIResponse(message);
    messages.appendChild(renderChatMessage("ai", response));
    messages.scrollTop = messages.scrollHeight;
  }, 650);
}

function setChatVoice(voice) {
  AppState.chatVoice = voice;
  document.querySelectorAll(".voice-pill").forEach(el => {
    el.classList.toggle("active", el.dataset.voice === voice);
  });
}

function askQuickPrompt(prompt) {
  document.getElementById("chat-input").value = prompt;
  sendChatMessage();
}
