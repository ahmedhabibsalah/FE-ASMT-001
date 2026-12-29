# Service Operations Dashboard

An admin dashboard for a service request platform (assessment FE-ASMT-001). Operations staff can monitor requests, follow providers on a live map and cancel pending requests.

Built with Next.js (App Router), React, TypeScript, Tailwind CSS, TanStack Query, TanStack Table and Leaflet. All data is synthetic and lives in memory.

## Setup

You need Node.js 22.12+ or 24. No API keys, database or paid services are needed.

```bash
npm install
npm run dev
```

Open http://localhost:3000 and sign in with a test account:

| Role             | Email                | Password          | Can cancel requests |
| ---------------- | -------------------- | ----------------- | ------------------- |
| Operations Admin | `admin@example.com`  | `admin-test-123`  | Yes                 |
| Read-only Viewer | `viewer@example.com` | `viewer-test-123` | No                  |

For a production build, run `npm run build` and then `npm start`.

There is one optional setting. To see session expiry quickly, copy `.env.example` to `.env.local`, set `SESSION_TTL_SECONDS=15` and restart.

## Tests

```bash
npm test                          # unit, API and component tests (Vitest)
npx playwright install chromium   # once, before the first browser test run
npm run test:e2e                  # browser tests (Playwright), builds the app first
npm run lint
npm run typecheck
```

| Required scenario                                   | Where it is tested                                                         |
| --------------------------------------------------- | -------------------------------------------------------------------------- |
| List filtering, pagination and error recovery       | `request-dashboard.test.tsx`, `query-requests.test.ts`                     |
| Admin cancellation, and unauthorized or invalid one | `operations.test.ts`, `request-details.test.tsx`, `e2e/requests.spec.ts`   |
| Duplicate and outdated events don't replace state   | `apply-live-event.test.ts`, `live-connection.test.ts`, `simulator.test.ts` |
| End-to-end: sign in, view a request, cancel it      | `e2e/requests.spec.ts`                                                     |

The browser tests also cover reconnecting after being offline, an ended session, a phone-size screen and automated accessibility scans.

## API

All endpoints are Next.js route handlers under `/api`.

| Method | Endpoint               | Notes                                                                |
| ------ | ---------------------- | -------------------------------------------------------------------- |
| POST   | `/auth/login`          | 400 for a missing field, 401 for wrong credentials                   |
| GET    | `/auth/me`             | Current user, role and session expiry                                |
| POST   | `/auth/logout`         | 204                                                                  |
| GET    | `/requests`            | `search`, `status`, `sortBy`, `sortDir`, `page`, `pageSize` (max 50) |
| GET    | `/requests/:id`        | 404 if unknown                                                       |
| POST   | `/requests/:id/cancel` | Admin only (403). 404 if unknown, 409 if no longer pending           |
| GET    | `/providers`           | Status and latest coordinates                                        |
| GET    | `/events`              | Live changes as Server-Sent Events                                   |

Every endpoint except login and logout returns 401 without a valid session. Errors look like `{ "error": { "code": "conflict", "message": "..." } }`.

## Architecture

```
src/
  domain/      Types and rules shared by the server and the client
  server/      Mock backend: store, seed data, simulator, sessions
  app/         Pages and API routes
  features/    UI by feature: auth, requests, providers, live
  components/  Shared UI
  lib/         API client, query client, small helpers
e2e/           Browser tests
```

- **One source of truth on the server.** The API and the simulator use the same `Store`. Every change goes through it and publishes an event, so the API and the live stream can't disagree.
- **TanStack Query holds all server data on the client.** There is no second copy in a global store. Live events update the same cache the components read from.
- **The API does the searching, sorting and paging.** TanStack Table only manages columns and the selected sort. Filters are kept in the URL, so a view survives a reload and can be shared.
- **Cache Components is off** in `next.config.ts`, because every page depends on the signed-in user.

## Real-time synchronization

Updates only go from server to client, so the app uses Server-Sent Events instead of WebSockets. They run over plain HTTP and use the same session cookie.

- **Duplicate and older events:** each request and provider has a `version` that goes up by one with every change. An event is ignored unless its version is higher than the one already held. The simulator repeats old events on purpose to exercise this.
- **Event contents:** an event carries every field that can change, so missing one in between does no harm.
- **Events that overtake a fetch:** if an event arrives while a fetch for the same data is running, the fetch is cancelled and repeated, because its response may be older than the event.
- **Counts, order and filters:** a request event updates the visible row at once, then refetches the list, because only the API knows the new counts and page contents.
- **Reconnecting:** every time the stream connects, the client refetches everything. Missed events are not replayed.
- **Status on screen:** the header shows Connecting, Live or Reconnecting. A provider's location is marked out of date after 15 seconds without an update. One seeded provider is offline, so this state is always visible.

The simulator is deterministic. It starts with the first live connection and ticks every 2 seconds. Providers move on each tick and a request changes status about every 10 seconds. It always leaves four requests pending, so there is one to cancel. After a few minutes only the providers keep moving. Restart the server to reset the data.

## Security

### In this project

- The session cookie holds a random token and is `HttpOnly` and `SameSite=Lax`. The user and role stay on the server.
- Sessions expire on the server and end immediately on sign-out. The live stream checks its session before sending each event.
- Every API route checks the session itself. The admin check runs in the API, and hiding the button in the UI is only for usability.
- Input is validated with Zod. A wrong email and a wrong password give the same error.
- The test passwords exist only in server code and in this README. No secrets are sent to the browser.

### In production

- **Session cookies:** always `Secure`, with a `__Host-` name prefix, and only served over HTTPS. Sessions would be kept in a shared store such as Redis, with a new token at sign-in, an idle timeout as well as a fixed limit, and a way to revoke all of a user's sessions. Passwords would be hashed with Argon2id, or sign-in handed to an identity provider, with rate limiting on the login endpoint.
- **CSRF:** `SameSite=Lax` already blocks cross-site POST requests in current browsers. I would also check the `Origin` header on every request that changes data, and add a CSRF token if the API had to accept requests from other sites.
- **Authorization:** the backend stays the only authority. It would load the user's current permissions on every request, check access to the specific record as well as the role, deny by default, and keep an audit log of who cancelled what.
- **Also:** a Content Security Policy, and dependency and secret scanning in CI.

## Assumptions

- A request can only be cancelled while it is pending, and cancelling can't be undone.
- A provider handles one accepted request at a time.
- The summary counts cover all requests, whatever filters are applied to the table.
- Sessions have a fixed length and are not extended by activity.

## Known limitations

- Data and sessions are in memory. They reset when the server restarts, and the app must run as a single server process.
- The map background comes from OpenStreetMap and needs internet access. Without it, the markers and the provider list still work.
- A connection that hangs without closing is not detected directly. Locations are marked out of date after 15 seconds, but the header would still say Live.
- Location age compares the browser's clock with the server's, so a wrong clock on the user's computer affects it.
- The interface is in English only and has no dark theme.
- From the optional list, live updates use Server-Sent Events instead of WebSocket. Marker clustering, charts, CSV export, Docker and CI are not included.

## AI assistance

Claude (Anthropic) was used throughout this project: to plan the steps, write most of the code, tests and documentation, and debug problems. I applied the work in stages and ran the checks along the way.
