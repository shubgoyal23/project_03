# QuoteDesk

A mobile-friendly UAE service request board. Browse fictional requests, narrow results by category, and post a request with a budget in AED.

## Run locally

Use Node.js 24 and npm. From the extracted project directory run

```sh
npm ci
npm run dev
```

Open [QuoteDesk](http://127.0.0.1:3000). The first launch creates the schema and six sample requests with 15 fictional quotes. No database credentials or separate service are needed. Stop the server with Ctrl+C before switching modes. For a production build run `npm run build` followed by `npm start`. Restart the dev server after editing Express code.

## Try it

1. Filter by Painting. The sample apartment request has three quotes.
2. Submit an empty form to see the field errors. On a phone, tap **New request** to jump to the form.
3. Post a Moving request. The filter clears and the new request appears first with zero quotes. Reload to confirm persistence.

4. Select the **quote count** on a request. Enter a fictional provider name and price. The separate page lists offers newest first. Return to All requests to see the updated count.

## Quote API

GET /api/requests/:id/quotes returns the request and its offers. POST to the same URL with JSON `{"provider":"Palm Works","amount":"350.50"}` to save a quote. Provider names must contain 2–80 characters. Prices follow the budget rules below. Missing requests return 404.

## Request API

```sh
curl http://127.0.0.1:3000/api/requests
curl 'http://127.0.0.1:3000/api/requests?category=Moving'
curl -X POST http://127.0.0.1:3000/api/requests \
  -H 'Content-Type: application/json' \
  -d '{"title":"Move studio furniture","category":"Moving","budget":"950.50","city":"Dubai"}'
```

GET returns a newest-first array (200). POST returns the saved object (201). Each object includes the four input fields plus id, createdAt (ISO timestamp) and quoteCount. PostgreSQL decimal amounts serialize as strings to preserve precision.

| Field | Rules |
| --- | --- |
| title | 3–100 characters after trimming |
| category | Painting, Cleaning, Moving, Electrical, Plumbing, Carpentry or Other, case-sensitive |
| budget | Number or decimal string from 0.01 through 99999999.99 AED, up to two decimal places |
| city | 2–60 characters starting with a letter, allowing spaces, periods, apostrophes and hyphens |

Invalid submissions return 400 with field messages under `errors`. An unknown category filter or malformed JSON returns 400 with an `error` message. The JSON body limit is 16 KB (413).

## Implementation

- `src/server.ts` mounts Express and Next.js on the same loopback port. Override it with PORT.
- `src/app/` holds the responsive Next.js interface. `src/shared.ts` supplies categories and validation to both the browser and Express.
- `src/api/router.ts` exposes the endpoints. `src/api/db.ts` uses Drizzle ORM with PGlite, PostgreSQL compiled to WebAssembly. A left join counts non-null quote IDs per request, including requests with no matches. An indexed foreign key links quotes to requests.
- The database lives in `other/.data` by default. Set DATA_DIR to a fresh directory to start a new demo. Use one server per directory. This local exercise has no authentication or multi-process database hosting. Anyone with access can submit sample quotes.

## Verification

Run `npm test`. The five integration tests start Express on a temporary port with an isolated in-memory PostgreSQL instance. They verify creation and listing, field validation without insertion, and filtering, quote submission and counts, and seed persistence across restarts.

## AI disclosure

OpenAI Codex generated the implementation, sample data, tests, documentation and walkthrough script, ran the build and tests, and automated browser checks and screen capture. The walkthrough uses synthetic narration from ElevenLabs (George).
