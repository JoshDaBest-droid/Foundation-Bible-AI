# Foundation Bible Chat

A private, calm, scripture-centered Bible app prototype — AI Bible chat, the
complete offline King James Version, personal prayer, journaling, and
reading plans. No streaks, no public feeds, no social features. Everything
is local-first: nothing you write leaves your device.

This is a **static, dependency-free web prototype** — plain HTML/CSS/JS,
no build step, no server, no API keys. Open `index.html` in a browser and
it runs.

## Features

- **AI Bible Chat** — four voices (Pastoral, Scholarly, Devotional, WWJD).
  Every response is grounded in scripture: it retrieves relevant verses
  first, then answers only from what it retrieved, and always renders
  tappable citation cards. Retrieval spans the **entire offline KJV**
  (31,102 verses) — direct references (`"explain John 3:16"`), curated
  topical matches for common life questions, and full-text search across
  all 66 books for anything else (people, doctrines, specific topics).
  Ask it to build a short mood-based scripture journey too (e.g. "make me
  a journey for feeling anxious") — there's no separate journeys screen,
  it's conversational. A small disclaimer at the bottom of the screen
  makes clear this is a study tool, not a replacement for a pastor or church.
- **Bible Reader** — the complete King James Version, all 66 books,
  1,189 chapters, 31,102 verses, bundled locally for full offline use.
  Book/chapter navigation, tap-to-study verse panel (cross-references,
  commentary, AI insight), highlights, bookmarks, and full-text search.
- **Prayer** — fully private. A Personalized Verse Generator (pick a topic,
  get a random related Bible verse — just the verse, nothing added) plus
  your own written prayers, saved only to your device. No public wall,
  no other users.
- **Journal** — private reflections, saved verses, and notes.
- **Plans** — structured reading plans with simple per-day progress
  tracking and no gamification.
- **Settings** — three theme packs (Nature, Minimalist, Classical) each
  with light/dark variants, text scaling, high contrast, reduced motion,
  and an RTL layout preview.

## Getting started

No install, no build, no server:

```
git clone <this-repo-url>
cd cornerstone-bible
```

Then just open `index.html` in a browser (double-click it, or drag it into
a browser window). Everything — including the full Bible text — is bundled
locally, so it works fully offline after that.

## Project structure

```
cornerstone-bible/
├── index.html                 # App shell — all screens
├── css/
│   └── styles.css             # Design system: themes, layout, components
└── js/
    ├── data/
    │   ├── kjv-full.js        # Complete KJV text, all 66 books (public domain)
    │   ├── bible-data.js      # Curated verse set for AI grounding + commentary
    │   └── devotionals.js     # Daily devotionals, reading plans, mood->verse pools for AI journeys
    ├── features/
    │   ├── chat.js            # AI chat: retrieval, voices, journeys, safety routing
    │   ├── reader.js          # Bible reader: navigation, search, verse panel
    │   ├── prayer.js          # Personalized Verse Generator + private prayer log
    │   ├── journal.js         # Private journal (localStorage)
    │   └── plans.js           # Reading plans
    └── app.js                 # Router, theming, accessibility, init
```

## How the AI chat works (and its limits)

This prototype has **no live LLM and no API calls** — it's a deterministic,
fully offline retrieval + template system that mirrors the retrieval half
of a real RAG pipeline:

1. Detect a direct verse reference in the message (e.g. "John 3:16"), if any.
2. Match against a small hand-curated, tagged verse set for common topics
   (anxiety, grief, doubt, purpose, etc.) — kept because their context is
   verified, not guessed.
3. Fall back to full-text search across all 31,102 KJV verses (with light
   stemming) for anything the curated set doesn't cover.
4. Never respond without at least one citation.

A production version would replace step 3's template rendering with a real
LLM call (e.g. Claude), constrained to the retrieved passages, plus a
post-generation check that regenerates the response if it makes any claim
not traceable to a returned verse.

## Data & privacy

All user data (journal entries, highlights, bookmarks, saved prayers, plan
progress, theme/accessibility preferences) is stored in the browser's
`localStorage` only. Nothing is sent to a server — there is no backend in
this prototype. Settings → Privacy has a button to clear all local data.

## License

KJV text is public domain. App code is provided as-is for prototyping and
demonstration purposes.
