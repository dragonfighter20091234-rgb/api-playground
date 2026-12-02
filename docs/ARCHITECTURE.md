# Architecture

Apiary is a small React + TypeScript client backed by a local Express demo service. Vite serves the client at `127.0.0.1:3002` and forwards `/api` requests to the Express process at `127.0.0.1:3003`.

```text
React workspace ── same-origin /api/demo/* ── Vite dev proxy ── Express demo API
       │                                                          │
       └── localStorage (collections + history)                   └── in-memory fixtures
```

The request composer intentionally accepts only `/api/demo/*` route paths. There is no arbitrary URL input or server-side forwarding service. All editable headers are sent only to the local demo service. `GET /api/demo/profile` demonstrates a fixed local bearer token (`demo-token`); it is not a credential for another service. Collection import applies the same route restriction.

## Demo routes

| Route | Methods | Behavior |
| --- | --- | --- |
| `/api/demo/tasks` | GET, POST | List tasks or create one |
| `/api/demo/tasks/:id` | GET, PUT, PATCH, DELETE | Read, replace, partially update, or remove a task |
| `/api/demo/profile` | GET | Local profile requiring `Bearer demo-token` |
| `/api/demo/echo` | POST, PUT, PATCH | Return the submitted JSON and selected headers |
| `/api/health` | GET | Process health |

Task data is in memory and resets when the API process restarts. Collections and the latest 40 request history entries persist in the current browser profile.

