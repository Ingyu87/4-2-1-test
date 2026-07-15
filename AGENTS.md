# AGENTS.md

## Cursor Cloud specific instructions

### What this is
"AI 글쓰기 교실" is a Korean elementary-school writing app: a static frontend
(`index.html`, `script.js`, `style.css`) plus Vercel-style serverless functions in
`api/` (`generateStory.js`, `generateImage.js`, `getFeedback.js`) that proxy to Google's
Gemini/Imagen APIs. There is no database and no build step.

### Running locally (development)
- `node dev-server.js` (or `npm run dev`) starts a zero-dependency Node harness on
  `http://localhost:3000`. It serves the static files and maps `POST /api/<name>` to
  `api/<name>.js`, reproducing the Vercel runtime contract (`req.body` parsed,
  `res.status().json()`). `dev-server.js`/`package.json` exist only for local dev; they
  are not used in production.
- Production is Vercel: `api/*.js` are auto-routed to `/api/*` (no `vercel.json`).
- There is no test suite, no linter config, and no build command in this repo.

### Non-obvious gotchas
- The API routes require env vars to actually return data:
  - `GEMINI_API_KEY` (required) — used by `generateStory` and `getFeedback`.
  - `IMAGEN_API_KEY` (optional) — used by `generateImage`; falls back to `GEMINI_API_KEY`.
    Image generation failure is caught client-side and does not block the flow.
  Without a valid key, `/api/*` returns HTTP 500 with Google's "API key not valid" error;
  the frontend then shows a "오류가 발생했어요" alert. The UI (pages 1–2, form navigation,
  writing form) works fully without any key.
- The frontend loads Tailwind, html2canvas, and jsPDF from CDNs, so rendering and PDF
  export need outbound internet access.
- `dev-server.js` and `api/*.js` are ES modules; `package.json` sets `"type": "module"`.
  `dev-server.js` imports handlers fresh per request, so editing `api/*.js` is picked up
  on the next request without restarting the server.
