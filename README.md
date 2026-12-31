<img title="Logo" alt="Logo" src="/screenshots/Chores-Logo.png">

# Chores Admin (`chores-web`)

Angular 17 admin interface for [chores-host](https://www.github.com/su0h/chores-host).

The legacy public chore-displaying components (`ChoresContainerComponent`, `HeaderComponent`) remain in the repository unrouted so they can be restored later; `/` currently routes to `/admin` (redirecting unauthenticated users to `/login`).

## Security Design

- **Short-lived access JWT kept strictly in memory** (never `localStorage` or `sessionStorage`).
- **Rotating `HttpOnly` refresh cookie** exchanged via single-flight `POST /api/v1.0/auth/refresh` with `X-Requested-With: chores-web`.
- **Hybrid auth support**: Local username/password login and server-side **Pocket ID (OIDC / OAuth 2.0 + PKCE)** sign-in (conditionally shown via `GET /api/v1.0/auth/config`).
- **Hardened Nginx container** (`nginx:1.27-alpine`) with `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `Cache-Control: no-store` on `index.html`.

## Features

- **Chore Assignments**: Create pairings, edit/reassign (including `PENDING`/`DONE` status), atomic one-click swap between two assignments, and unassign.
- **Assignees**: Add, rename, and safely delete persons (warns before unassigning + deleting).
- **Chores**: Add, rename, reorder rotation sequence, and safely delete tasks.
- **Rotation Controls**: Displays last modified timestamp with confirmed **Shift Forward** and **Unshift** actions.
- **QR Chore Check-In**: Public check-in view at `/check-in?taskId=<id>` (also supporting `/check-in/<id>` and redirecting `/check-in.html?taskId=<id>` for existing QR codes) backed by `GET/POST /api/v1.0/task-assignments/acknowledge/{taskId}`.
- **Account Management**: Provider badge (`Local` / `Pocket ID`), Change Password dialog (local accounts), and Sign Out.

## Local Development

```bash
npm ci
npm start
```

`src/environments/environment.ts` uses same-origin `API_BASE_URL: ''`, and `proxy.conf.json` forwards `/api/*` to `http://localhost:8080` (preserving `Origin` for CSRF checks). Ensure `chores-host` is running with `AUTH_COOKIE_SECURE=false` and `http://localhost:4200` included in `CORS_ORIGINS`.

## Production Docker Build

```bash
docker build -t chores-web .
# Cross-origin API:
docker run -p 4200:4200 -e API_BASE_URL=https://api.example.com chores-web
# Same-origin Nginx reverse proxy (recommended, enables SameSite=Strict cookies):
docker run -p 4200:4200 -e API_SAME_ORIGIN=true chores-web
```

For production deployments, proxying `/api/` through the same Nginx origin (see the commented block in `nginx/nginx.conf`) allows setting `AUTH_COOKIE_SAMESITE=Strict` and avoids cross-origin cookies.