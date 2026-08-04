# Run Guide — ofijan-exam (Next.js)

## How to reproduce artifacts

A fresh checkout needs nothing beyond dependencies and a working `.env`-free default.

1. Install dependencies (the lockfile is `package-lock.json`):
   ```
   npm ci --no-audit --no-fund
   ```
   Notes:
   - If `npm ci` fails with `ENOTEMPTY` / `rmdir` errors (a known npm-on-Windows issue with a partially-removed `node_modules`), delete `node_modules` first (`rm -rf node_modules`; if files are locked, retry or close apps watching the folder), then rerun `npm ci`.
   - The very first install is slow (5–15 min on Windows) — do not kill it early.
2. No `.env*` files exist in the repo and none are required to run:
   - API base URL defaults to `https://ofijan.barakaagroplc.com/api` (see `src/shared/lib/config.ts`).
   - If a local/other backend is needed, create `.env.local` with `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_BACKEND_URL`.

## How to run the server

```
npm run dev
```

- Default URL: http://localhost:3000
- Default port: 3000. If it is taken, use `next dev -p <port>` (e.g. `npm run dev -- -p 3001`).
- ⚠️ Next.js 16 will NOT run two dev servers against the same project directory: if `next dev` is already running on the default port, a second `npm run dev -- -p 3001` exits immediately with "Another next dev server is already running." In that case reuse the existing server (check `netstat -ano | grep :3000` for the PID) instead of starting a new one.
- Next.js 16 with Turbopack; the first page compile takes ~30–60s. `.next/` is created on first run (it is gitignored).
- To run detached on Windows (Git Bash):
  ```
  nohup npm run dev > .freebuff/preview-<id>.log 2>&1 &
  ```
  Confirm it answers: `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000`
