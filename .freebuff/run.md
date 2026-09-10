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

1. Start the Next.js dev server (Turbopack) on the default port 3000, detached
   so it outlives the terminal session. On Windows use PowerShell
   `Start-Process` — name the executable exactly (`npm.cmd`), and send stdout
   and stderr to DIFFERENT files (PowerShell fails if both point at one path):

   ```powershell
   powershell -NoProfile -Command "Start-Process -FilePath 'npm.cmd' -ArgumentList 'run','dev','--','-p','3000' -RedirectStandardOutput '<log>.log' -RedirectStandardError '<log>.log.err' -WindowStyle Hidden -PassThru"
   ```

   Always pass the port explicitly (`-- -p 3000`). Starting a server right
   after killing the previous one makes Next.js see the dying listener as
   occupied and auto-pick a random port (observed: 58008).

   The Start-Process call can hang the calling shell past its timeout — that
   is harmless; confirm liveness afterwards with
   `powershell -NoProfile -Command "Get-Process -Id <pid>"` and
   `netstat -ano | findstr :3000` (the PID listening is the node server).

2. **Next.js 16 single-instance guard (important).** `next dev` refuses to
   start if another `next dev` server is already running for the SAME
   directory — even on a different port. It prints
   `⨯ Another next dev server is already running` with the existing server's
   PID and exits. Before starting a second instance, health-check the existing
   listener:

   ```bash
   curl --noproxy '*' -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3000/
   ```

   - If it answers `200`, it is the healthy dev server for this project —
     register the preview against it directly. Do NOT start a second server.
   - If it does NOT answer (dead listener from a crashed session), kill that
     PID, wait for the port to clear in netstat, then start fresh per step 1.

3. Verify it answers before registering the preview:

   ```bash
   curl --noproxy '*' -s -o /dev/null -w "%{http_code}" http://localhost:3000/
   ```

   Then register the preview with the URL and the node PID listening on 3000.

Notes:

- **Turbopack stale-cache 404s.** If dynamic routes (`/exam/[id]`,
  `/student/exam/[id]`) return 404 while static routes work — especially after
  a server swap or crash — the `.next/dev` filesystem cache is stale. Stop the
  server, `rm -rf .next`, and start again. Route files exist in `src/app/`; a
  missing-route 404 with no `○ Compiling` line in
  `.next/dev/logs/next-development.log` means cache, not code.
- Known quirk: port 3000 can hold a dead listener from a crashed earlier
  session (node `start-server.js` that never answers). Don't kill it blindly —
  it may belong to another thread; health-check it first as in step 2.
- `curl` needs `--noproxy '*'` here: a proxy env var makes plain `curl` return
  `000` even when the server is fine.
- First page compile takes a while on this filesystem (cold Turbopack cache
  can exceed a minute; watch the dev log for `○ Compiling /...` → `✓`), later
  navigations are fast. The preview browser can show the previous page while a
  compile runs — wait and re-screenshot before concluding anything.
- `next.config.ts` sets a dev CSP with `'unsafe-eval'` — required for
  Turbopack dev mode.
- Historical: the repo once carried an `src/app/exams/[id]/{attempt,result}`
  WIP tree that collided with a same-level differently-named dynamic segment
  (`[id]` vs `[category]` — Next.js rejects that pairing and the whole dev
  server refuses to compile). That tree no longer exists; only
  `src/app/exams/department/[id]` remains, which is fine. If an
  `src/app/exams/[id]/` directory ever reappears alongside another dynamic
  segment at the same level, merge them under one segment name or the server
  will not compile.
