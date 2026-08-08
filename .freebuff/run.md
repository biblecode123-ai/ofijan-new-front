# Run Doc — ofijan-new-front (Next.js)

## How to reproduce the artifacts

A fresh checkout needs only:

- `npm install` (or `npm ci`) in the project root — `node_modules` is the only
  artifact required. There is no `.env.local` or `.env` file to copy; the app
  reads config from `src/shared/lib/config.ts` and environment variables that
  have sensible defaults for local dev.
- The `.freebuff/` directory is local tooling state (gitignored) and is NOT
  required to run the app.

## How to run the server

1. **Route-conflict fix (required before `next dev` will compile).** Next.js
   rejects two differently-named dynamic segments at the same path level
   (`'category' !== 'id'`), which aborts the whole dev server. The repo carries
   an exam-attempt flow (untracked WIP by another agent) that originally lived
   at `src/app/exams/[id]/attempt` and `src/app/exams/[id]/result`, colliding
   with the committed `src/app/exams/[category]` route. Fix: those two pages
   were merged under the committed segment — `src/app/exams/[category]/attempt`
   and `src/app/exams/[category]/result` — and their `params?.id` reads updated
   to `params?.category`. URLs are unchanged (`/exams/123/attempt` still
   matches `[category]/attempt`). If you ever recreate a `src/app/exams/[id]/`
   directory, remember this rule or the server will refuse to compile.

2. Start the Next.js dev server with Turbopack (default port 3000):

   ```bash
   npm run dev
   ```

3. To run on a specific port (e.g. when 3000 is already occupied by a zombie
   `next` process that no longer answers HTTP):

   ```bash
   npm run dev -- -p 3001
   ```

4. Detached (survives the terminal session), with logs:

   ```bash
   nohup npm run dev -- -p 3001 > .freebuff/preview-<thread>.log 2>&1 &
   ```

5. Verify it answers before registering the preview:

   ```bash
   curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/
   ```

   Expect HTTP 200 after ~30–45s of first compile on a slow filesystem (watch
   the log for "✓ Ready in …s" and then a "✓ Compiled / …" line). Then
   register the preview with the URL `http://localhost:3001` and the node PID
   found via `netstat -ano | grep LISTENING | grep :3001`.

Notes:

- Known quirk: port 3000 can hold a dead listener from a crashed earlier
  session (node `start-server.js` that never answers). Don't kill it blindly —
  it may belong to another thread; just pick a free port like 3001.
- First page compile takes a while on this filesystem (cold Turbopack cache
  can exceed a minute); later navigations are fast.
- `next.config.ts` sets a dev CSP with `'unsafe-eval'` — required for
  Turbopack dev mode.
