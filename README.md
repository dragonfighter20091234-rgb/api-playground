# Apiary API Playground

A focused API workspace for learning, prototyping, and exploring a safe demo service. Compose requests, inspect responses, save a collection, and replay recent calls in a calm, responsive interface. The public Netlify version routes the same fixed demo endpoints through a Netlify Function.

## Screenshot

![Apiary API Playground workspace preview](docs/screenshots/api-playground-preview.svg)

## Features

- GET, POST, PUT, PATCH, and DELETE request methods.
- Request name, local route, editable headers, JSON body, and fixed bearer-token demo.
- Response status, latency, payload size, pretty/raw body, and response headers.
- Starter collection, request search, local history, and add/remove requests.
- Validated JSON collection import and one-click export.
- Responsive layout, accessible labels, request-in-progress state, error feedback, and browser persistence.
- Included Express API with task CRUD, profile auth example, and request echo route.

## Safety and scope

This is a learning environment. The request builder and imported collection validator accept only `/api/demo/*` paths. There is no arbitrary target URL or outbound request proxy. Editable headers are sent to the demo service only. The `demo-token` value is a public fixture used by the profile route; never reuse it as a real credential. Demo task state is in memory and can reset when a serverless function instance restarts.

## Requirements

- Node.js 22 or later
- npm

## Run locally

```bash
npm ci
npm run dev
```

Open [http://127.0.0.1:3002](http://127.0.0.1:3002). The Vite client and Express API start together. To configure the API port, copy `.env.example` to `.env`; the default API port is `3003`. Netlify uses `netlify/functions/demo.mts` for the same-origin demo routes.

Try the sample requests in the left sidebar. The profile route uses the included `Bearer demo-token`. Task fixture data is held in memory and resets when the API restarts. Request collections and the most recent 40 history entries are stored in browser local storage.

## Validation

```bash
npm run test
npm run lint
npm run typecheck
npm run build
```

The tests exercise list/create, update/delete, validation, local bearer auth, echo behavior, and unknown routes. See [`docs/FEATURES.md`](docs/FEATURES.md) and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for details.

## License

MIT. See [LICENSE](LICENSE).

