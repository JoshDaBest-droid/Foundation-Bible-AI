/* Foundation Bible Chat — AI grounding corpus (King James Version, public domain).
   This small tagged subset powers the AI chat's local retrieval (which verses
   to cite for a given topic). The full 66-book KJV text lives in kjv-full.js
   and is what the Bible Reader and Search actually read from —
   this file's `text` fields are kept in exact KJV wording so citations shown
   in chat match what the reader shows when tapped. */

const VERSES = [
  { ref: "John 3:16", book: "John", chapter: 3, verse: 16,
    text: "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.",
    tags: ["love", "salvation", "purpose", "hope"] },
  { ref: "John 3:17", book: "John", chapter: 3, verse: 17,
    text: "For God sent not his Son into the world to condemn the world; but that the world through him might be saved.",
    tags: ["love", "salvation", "grace"] },
  { ref: "Psalm 23:1", book: "Psalms", chapter: 23, verse: 1,
    text: "The LORD is my shepherd; I shall not want.",
    tags: ["peace", "provision", "trust", "comfort"] },
  { ref: "Psalm 23:4", book: "Psalms", chapter: 23, verse: 4,
    text: "Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.",
    tags: ["fear", "grief", "comfort", "anxious", "grieving"] },
  { ref: "Psalm 34:18", book: "Psalms", chapter: 34, verse: 18,
    text: "The LORD is nigh unto them that are of a broken heart; and saveth such as be of a contrite spirit.",
    tags: ["grieving", "comfort", "crisis", "brokenhearted"] },
  { ref: "Psalm 46:1", book: "Psalms", chapter: 46, verse: 1,
    text: "God is our refuge and strength, a very present help in trouble.",
    tags: ["anxious", "fear", "comfort", "trouble"] },
  { ref: "Psalm 46:10", book: "Psalms", chapter: 46, verse: 10,
    text: "Be still, and know that I am God: I will be exalted among the heathen, I will be exalted in the earth.",
    tags: ["peace", "anxious", "stillness", "trust"] },
  { ref: "Philippians 4:6", book: "Philippians", chapter: 4, verse: 6,
    text: "Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.",
    tags: ["anxious", "prayer", "peace", "worry"] },
  { ref: "Philippians 4:7", book: "Philippians", chapter: 4, verse: 7,
    text: "And the peace of God, which passeth all understanding, shall keep your hearts and minds through Christ Jesus.",
    tags: ["peace", "anxious", "comfort"] },
  { ref: "Philippians 4:8", book: "Philippians", chapter: 4, verse: 8,
    text: "Finally, brethren, whatsoever things are true, whatsoever things are honest, whatsoever things are just, whatsoever things are pure, whatsoever things are lovely, whatsoever things are of good report; if there be any virtue, and if there be any praise, think on these things.",
    tags: ["gratitude", "purpose", "mind"] },
  { ref: "Romans 8:28", book: "Romans", chapter: 8, verse: 28,
    text: "And we know that all things work together for good to them that love God, to them who are the called according to his purpose.",
    tags: ["purpose", "hope", "doubt", "hardship"] },
  { ref: "Matthew 6:26", book: "Matthew", chapter: 6, verse: 26,
    text: "Behold the fowls of the air: for they sow not, neither do they reap, nor gather into barns; yet your heavenly Father feedeth them. Are ye not much better than they?",
    tags: ["anxious", "provision", "worry", "trust"] },
  { ref: "Matthew 6:34", book: "Matthew", chapter: 6, verse: 34,
    text: "Take therefore no thought for the morrow: for the morrow shall take thought for the things of itself. Sufficient unto the day is the evil thereof.",
    tags: ["anxious", "worry", "future"] },
  { ref: "Matthew 11:28", book: "Matthew", chapter: 11, verse: 28,
    text: "Come unto me, all ye that labour and are heavy laden, and I will give you rest.",
    tags: ["rest", "burden", "work", "comfort", "anxious"] },
  { ref: "Proverbs 3:5", book: "Proverbs", chapter: 3, verse: 5,
    text: "Trust in the LORD with all thine heart; and lean not unto thine own understanding.",
    tags: ["trust", "doubt", "guidance", "decisions"] },
  { ref: "Proverbs 3:6", book: "Proverbs", chapter: 3, verse: 6,
    text: "In all thy ways acknowledge him, and he shall direct thy paths.",
    tags: ["trust", "guidance", "purpose", "decisions"] },
  { ref: "Isaiah 41:10", book: "Isaiah", chapter: 41, verse: 10,
    text: "Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness.",
    tags: ["fear", "anxious", "strength", "comfort"] },
  { ref: "1 Corinthians 13:4", book: "1 Corinthians", chapter: 13, verse: 4,
    text: "Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up,",
    tags: ["love", "relationships", "patience"] },
  { ref: "1 Corinthians 13:7", book: "1 Corinthians", chapter: 13, verse: 7,
    text: "Beareth all things, believeth all things, hopeth all things, endureth all things.",
    tags: ["love", "relationships", "hope", "endurance"] },
  { ref: "Jeremiah 29:11", book: "Jeremiah", chapter: 29, verse: 11,
    text: "For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.",
    tags: ["purpose", "hope", "future", "doubt"] },
  { ref: "James 1:2", book: "James", chapter: 1, verse: 2,
    text: "My brethren, count it all joy when ye fall into divers temptations;",
    tags: ["hardship", "joy", "trials"] },
  { ref: "James 1:5", book: "James", chapter: 1, verse: 5,
    text: "If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.",
    tags: ["wisdom", "doubt", "decisions", "guidance"] },
  { ref: "Genesis 1:1", book: "Genesis", chapter: 1, verse: 1,
    text: "In the beginning God created the heaven and the earth.",
    tags: ["creation", "purpose", "beginnings"] },
  { ref: "Galatians 5:22", book: "Galatians", chapter: 5, verse: 22,
    text: "But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith,",
    tags: ["joy", "peace", "patience", "growth", "gratitude"] },
  { ref: "Psalm 139:14", book: "Psalms", chapter: 139, verse: 14,
    text: "I will praise thee; for I am fearfully and wonderfully made: marvellous are thy works; and that my soul knoweth right well.",
    tags: ["identity", "purpose", "worth", "gratitude"] },
  { ref: "Joshua 1:9", book: "Joshua", chapter: 1, verse: 9,
    text: "Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.",
    tags: ["fear", "courage", "strength", "anxious"] },
];

// Public-domain-style short commentary notes (demo subset — condensed, Matthew Henry-influenced).
const COMMENTARY = {
  "John 3:16": "Often called 'the gospel in a sentence.' The verse moves from God's love (motive), to the gift of the Son (means), to belief (response), to eternal life (result). 'Whosoever' signals the offer is universal, not restricted to one nation or class.",
  "Psalm 23:1": "Written by David, a literal shepherd. Calling the LORD 'my shepherd' is intensely personal, not abstract theology — it claims a relationship, not just a doctrine.",
  "Philippians 4:6": "Paul wrote this from prison. The command to 'be careful for nothing' isn't naive positivity — it's paired immediately with a concrete action: bring it to God in prayer and supplication, with thanksgiving even before the outcome is known.",
  "Romans 8:28": "'All things work together for good' does not mean all things ARE good. It means God is able to weave hardship into a good purpose for those who love him — a promise about God's faithfulness, not a denial of pain.",
};

const CROSS_REFS = {
  "John 3:16": ["Romans 5:8", "1 John 4:9", "John 3:17"],
  "Psalm 23:1": ["John 10:11", "Psalm 100:3", "Isaiah 40:11"],
  "Philippians 4:6": ["1 Peter 5:7", "Matthew 6:25", "Philippians 4:7"],
  "Romans 8:28": ["Genesis 50:20", "Jeremiah 29:11"],
};

/* Resolve any "Book Chapter:Verse" reference against the full offline KJV
   text (kjv-full.js). Used as the fallback whenever a ref isn't in the
   small curated VERSES set above — e.g. cross-references and search results. */
function parseRef(ref) {
  const m = ref.match(/^(.*)\s(\d+):(\d+)$/);
  if (!m) return null;
  let book = m[1].trim();
  if (book === "Psalm") book = "Psalms";
  return { book, chapter: parseInt(m[2], 10), verse: parseInt(m[3], 10) };
}
function lookupKJVVerse(ref) {
  const p = parseRef(ref);
  if (!p) return null;
  const b = KJV_DATA.find(x => x.name === p.book);
  if (!b) return null;
  const ch = b.chapters[p.chapter - 1];
  if (!ch) return null;
  return ch[p.verse - 1] || null;
}

/* The verses immediately before/after a reference, within the same chapter.
   This is how "AI explanation" features stay Bible-only: instead of
   generating interpretive commentary, they surface the actual surrounding
   scripture and let it speak for itself — no invented theology. */
function getChapterContext(ref, span = 1) {
  const p = parseRef(ref);
  if (!p) return [];
  const b = KJV_DATA.find(x => x.name === p.book);
  if (!b) return [];
  const ch = b.chapters[p.chapter - 1];
  if (!ch) return [];
  const out = [];
  const start = Math.max(1, p.verse - span);
  const end = Math.min(ch.length, p.verse + span);
  for (let v = start; v <= end; v++) {
    if (v === p.verse) continue;
    out.push({ ref: `${b.name} ${p.chapter}:${v}`, text: ch[v - 1] });
  }
  return out;
}

/* Shared by chat.js (scholarly voice) and reader.js (verse-sheet AI Insight)
   so both "AI explains this verse" surfaces use the same Bible-only source:
   immediate chapter context + cross-references, never invented commentary. */
function getBibleOnlyExplanation(ref) {
  const context = getChapterContext(ref, 1);
  const cross = (CROSS_REFS[ref] || [])
    .map(r => ({ ref: r, text: lookupKJVVerse(r) }))
    .filter(c => c.text);
  return { context, cross };
}
