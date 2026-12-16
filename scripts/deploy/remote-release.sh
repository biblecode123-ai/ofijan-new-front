#!/usr/bin/env bash
# Safe release switch for the Ofijan frontend on cPanel (Passenger).
#
# Usage:
#   remote-release.sh deploy   <app_dir> <tarball> <release_id>
#   remote-release.sh rollback <app_dir>
#
# deploy:   unpacks the tarball into "<app_dir>-releases/incoming-<id>" while the
#           live site keeps running, checks the unpacked copy is complete, and
#           only then swaps it into <app_dir> with quick same-disk renames. The
#           version it replaces is kept in "<app_dir>-releases/previous".
#           If unpacking fails or is killed, the live site is never touched.
# rollback: swaps "<app_dir>-releases/previous" back into <app_dir> and keeps
#           the failed release in "<app_dir>-releases/failed".
#
# Files the release does not ship (for example .env.local and tmp/) stay in
# <app_dir> and are never removed.
set -euo pipefail

# Everything a release ships; nothing else in the app folder is touched.
ITEMS=(.next public node_modules server.js package.json package-lock.json RELEASE)

log() { echo "[release] $*"; }

restart_app() {
  mkdir -p "$1/tmp"
  touch "$1/tmp/restart.txt"
  log "restart requested"
}

# Swap the release in $1 into the app folder $2, parking the live copy in $3.
swap_in() {
  local incoming="$1" app="$2" park="$3" item
  for item in "${ITEMS[@]}"; do
    if [ -e "$app/$item" ] || [ -L "$app/$item" ]; then
      mv "$app/$item" "$park/$item"
    fi
    if [ -e "$incoming/$item" ] || [ -L "$incoming/$item" ]; then
      mv "$incoming/$item" "$app/$item"
    fi
  done
}

check_complete() {
  local dir="$1" id="$2"
  local required=(server.js package.json .next/BUILD_ID node_modules/next/package.json RELEASE)
  local f
  for f in "${required[@]}"; do
    if [ ! -e "$dir/$f" ]; then
      log "unpacked release is missing $f"
      return 1
    fi
  done
  if [ "$(tr -d '[:space:]' < "$dir/RELEASE")" != "$id" ]; then
    log "unpacked release id does not match $id"
    return 1
  fi
}

deploy() {
  local app="$1" tarball="$2" id="$3"
  local releases="${app}-releases"
  local incoming="$releases/incoming-$id"

  [ -f "$tarball" ] || { log "tarball not found: $tarball"; exit 1; }
  mkdir -p "$app" "$releases"

  # Leftovers from an earlier deploy that was stopped part way.
  rm -rf "$releases"/incoming-* "$releases"/parking-*
  # Drop the older fallback copy first, so the server only ever holds two
  # copies at once (live + incoming). The live site keeps working meanwhile,
  # and the version being replaced becomes the new fallback below.
  rm -rf "$releases/previous" "$releases/failed"

  local attempt ok=0
  for attempt in 1 2; do
    rm -rf "$incoming"
    mkdir -p "$incoming"
    log "unpacking release $id (attempt $attempt)"
    # Low priority so the host's resource limits are less likely to stop it.
    if nice -n 19 tar -xzf "$tarball" -C "$incoming" && check_complete "$incoming" "$id"; then
      ok=1
      break
    fi
    log "unpack attempt $attempt failed"
    sleep 5
  done
  if [ "$ok" != 1 ]; then
    rm -rf "$incoming"
    log "could not unpack the release; the live site was not changed"
    exit 1
  fi

  local parking="$releases/parking-$id"
  rm -rf "$parking"
  mkdir -p "$parking"
  log "switching to release $id"
  swap_in "$incoming" "$app" "$parking"
  restart_app "$app"

  # Keep exactly one earlier version to fall back on.
  mv "$parking" "$releases/previous"
  rmdir "$incoming" 2>/dev/null || rm -rf "$incoming"
  rm -f "$tarball"
  # Keep a copy of this script beside the releases so a rollback can run even
  # if /tmp has been cleaned.
  cp "$0" "$releases/remote-release.sh" 2>/dev/null || true
  log "release $id is live; the version it replaced is kept for rollback"
}

rollback() {
  local app="$1"
  local releases="${app}-releases"
  local previous="$releases/previous"
  if [ ! -f "$previous/server.js" ] || [ ! -d "$previous/.next" ]; then
    log "no earlier version to roll back to"
    exit 1
  fi
  local failed="$releases/failed"
  rm -rf "$failed"
  mkdir -p "$failed"
  log "rolling back to $(cat "$previous/RELEASE" 2>/dev/null || echo 'the earlier version')"
  swap_in "$previous" "$app" "$failed"
  restart_app "$app"
  rm -rf "$previous"
  log "rollback done; the failed release is kept in $failed for inspection"
}

case "${1:-}" in
  deploy)
    [ $# -eq 4 ] || { echo "usage: $0 deploy <app_dir> <tarball> <release_id>" >&2; exit 2; }
    deploy "$2" "$3" "$4"
    ;;
  rollback)
    [ $# -eq 2 ] || { echo "usage: $0 rollback <app_dir>" >&2; exit 2; }
    rollback "$2"
    ;;
  *)
    echo "usage: $0 deploy|rollback ..." >&2
    exit 2
    ;;
esac
