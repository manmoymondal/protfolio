# Manmoy Mondal — Portfolio

Personal developer portfolio for **Manmoy Mondal**, Backend & AI Agent Developer.

**Live site:** https://manmoy-portfolio.vercel.app

## Stack

- React 19 + Vite
- Custom CSS (Swiss editorial / warm obsidian & parchment themes)
- `simple-icons` monochrome brand marks
- Live GitHub repository stats and contribution calendar
- Deployed on Vercel

## Local development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
```

## Music

Placeholder soundtrack by Kevin MacLeod (CC BY 4.0) — see `public/audio/ATTRIBUTION.md`.
To use your own songs, replace the files in `public/audio/` and update `src/data/music.js`.

## Ask AI

A grounded assistant about Manmoy's portfolio — reachable from the corner **Ask AI**
button or the ⌘K command palette. It answers only from the portfolio facts
(bio, stack, projects, availability, contact) and cites its sources.

- Endpoint: `api/ask.js` (Vercel serverless function, also served in `npm run dev` via Vite middleware)
- Retrieval: hybrid embeddings + lexical. Embeddings are built in-function (feature-hashed word / char-ngram / bigram vectors, TF-IDF weighted, query expansion, cosine similarity) — no external embedding API or extra key
- Streaming: responses stream as NDJSON (`meta` → `delta`* → `done`), rendered token by token with a caret
- Model: Groq chat completions (`openai/gpt-oss-120b`, falls back to `openai/gpt-oss-20b`; override with `GROQ_MODEL`)
- Env: `GROQ_API_KEY` (server-side only — set it in `.env.local` for local dev and in the Vercel project for production)
- No key / upstream failure: returns a short extractive answer from the knowledge base instead of erroring
- Update portfolio facts in `api/ask.js` (`CHUNKS`) and `src/data/projects.js`

## Deploy

```bash
npx vercel --prod
```
