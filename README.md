# Mesosystems Report Automation Server

AI-assisted CSV report generator that keeps your original template intact while refreshing KPI data for the latest sales window.

## What it does

- Accepts a `multipart/form-data` upload that includes a CSV template plus `from`/`to` ISO dates.
- Downloads raw Mesosystems AISales data, builds a concise summary, and samples up to 25 records for qualitative color.
- Calls OpenAI to rewrite **only row 5** using the summary/template context so the resulting CSV drops straight back into your spreadsheet.
- Returns the full CSV (with the fifth row replaced), the computed sales summary, and the AI explanation, so nothing else in the workbook shifts.

> ⚠️ Rows 1–4 act as headers/instructions. Every other row is emitted verbatim—only the fifth row is touched.

## Tech stack

- Node.js 18+/TypeScript
- Express 5
- Multer for in-memory CSV uploads (2 MB max)
- OpenAI SDK with JSON schema responses

## Requirements

- Node.js 18 or newer (Node 20 LTS recommended for parity with production Docker image)
- npm 9+
- OpenAI API key with access to `gpt-4o-mini` (override via `OPENAI_MODEL`)

## Project structure

```
src/
├── config.ts              # env wiring
├── index.ts               # Express bootstrap + healthcheck
├── routes/reportRoute.ts  # /api/reports/sales endpoint
├── services/              # OpenAI + sales client + report generator
├── utils/csvTemplate.ts   # CSV parsing/stringify helpers
└── types/                 # shared type definitions
template.csv               # sample template for quick testing
```

## Environment variables

| Name | Required | Default | Purpose |
| --- | --- | --- | --- |
| `OPENAI_API_KEY` | ✅ | – | Auth token for OpenAI. Requests fail fast if missing. |
| `OPENAI_MODEL` | ❌ | `gpt-4o-mini` | Override the completion model. |
| `PORT` | ❌ | `4000` | Express listen port. Railway injects its own automatically. |
| `SALES_API_BASE_URL` | ❌ | `https://8ix33tt85hbq5mvzv8a69n0zbd8oi4z7.up.railway.app/api/aisales` | AISales REST endpoint. |
| `SALES_API_KEY` | ❌ | `7xmi6wqec1zwsky9lelftoo5381jp9bf` | Shared key sent with every AISales call. Override outside of local play. |
| `SALES_API_TIMEOUT_MS` | ❌ | `60000` | Abort timeout for long-running sales exports. |

Create a `.env` file (ignored by git) or export the variables before running the server locally:

```bash
cp .env.example .env   # create this file or export the vars manually
```

## Local development

```bash
npm install
npm run dev           # ts-node-dev with hot reload
```

Useful scripts:

| Command | Description |
| --- | --- |
| `npm run dev` | Hot-reloading server (ts-node-dev). |
| `npm run build` | Type-checks and emits compiled JS to `dist/`. |
| `npm start` | Runs the compiled server. A `prestart` hook automatically runs `npm run build`, which also makes Railway deployments work out-of-the-box. |
| `npm test` | Placeholder target. |

## API reference

### `POST /api/reports/sales`

`multipart/form-data` fields:

| Field | Type | Description |
| --- | --- | --- |
| `template` | File | CSV template. Must include at least 5 rows. |
| `from` | Text | ISO-8601 date (`YYYY-MM-DD`). |
| `to` | Text | ISO-8601 date (`YYYY-MM-DD`). Must be equal/after `from`. |

Example request using `curl`:

```bash
curl -X POST http://localhost:4000/api/reports/sales \
  -F template=@template.csv \
  -F from=2024-01-01 \
  -F to=2024-01-31
```

Successful response (`200 application/json`):

```json
{
  "csv": "col1,col2,...\nvalue1,value2,...",
  "summary": { "...": "..." },
  "aiExplanation": "Row updated using ...",
  "rowValues": ["...", "..."]
}
```

Errors are surfaced as JSON `{ "error": "message" }` with an appropriate status code.

### Template guidelines

1. **Row 1** – placeholder tokens (e.g., `{{period}}`).
2. **Row 2** – formatting hints such as `currency`, `number`, etc.
3. **Row 3** – descriptions or examples.
4. **Row 4** – often blank/labels; preserved exactly.
5. **Row 5** – rewritten by the API.
6. Additional rows – emitted verbatim.

## Deploying to Railway

This repo ships with a production-ready multi-stage `Dockerfile`, making deployments deterministic regardless of Railway's default buildpacks. The resulting image runs on Node 20, compiles TypeScript during build, and exposes `/health` for monitoring.

### 1. Prepare the project

```bash
docker build -t mesosystems-report .
```

Ensure the image starts locally (optional):

```bash
docker run --rm -p 4000:4000 --env-file .env mesosystems-report
```

### 2. Push the repo to GitHub (or any git provider) and connect Railway

1. Create a new Railway project and choose “Deploy from Repository”.
2. Select this repository. Railway detects the `Dockerfile` automatically.
3. Set the service to deploy from the `main` branch (or whichever branch you prefer).

### 3. Configure variables

In the Railway dashboard (Service → Variables) add at least:

- `OPENAI_API_KEY`
- `SALES_API_BASE_URL` / `SALES_API_KEY` (replace the demo defaults)

Railway automatically injects `PORT`, so you rarely need to set it manually.

CLI equivalent:

```bash
railway login
railway link                 # run inside this repo
railway variables set OPENAI_API_KEY=sk-...
railway variables set SALES_API_KEY=... SALES_API_BASE_URL=https://...
railway up                   # builds via Dockerfile and deploys
```

### 4. Verify

Railway reports a healthy deployment once `/health` returns `{"status":"ok"}`. You can confirm via:

```bash
curl https://<your-service>.up.railway.app/health
```

## Troubleshooting

- **OpenAI errors** – ensure `OPENAI_API_KEY` is set and the model name is valid. The service fails fast if the key is missing.
- **Large CSVs** – uploads larger than 2 MB are rejected. Adjust the Multer limit in `src/routes/reportRoute.ts` if needed.
- **Slow AISales responses** – default timeout is 60s; update `SALES_API_TIMEOUT_MS` for longer ranges.

## License

ISC © Mesosystems. Contributions welcome via pull request.
