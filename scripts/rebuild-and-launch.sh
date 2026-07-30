#!/usr/bin/env bash
set -euo pipefail

project_dir="$(cd "$(dirname "$0")/.." && pwd)"
pid_file="$project_dir/.stickstick-vite.pid"
log_file="$project_dir/.stickstick-vite.log"
cd "$project_dir"

if [[ -s "$HOME/.nvm/nvm.sh" ]]; then
  source "$HOME/.nvm/nvm.sh"
  nvm use >/dev/null
fi

if [[ -f "$pid_file" ]] && kill -0 "$(<"$pid_file")" 2>/dev/null; then
  kill "$(<"$pid_file")"
  rm -f "$pid_file"
fi

npm run build
npm run dev -- --host 127.0.0.1 --port 5173 >"$log_file" 2>&1 &
echo $! >"$pid_file"
sleep 1
open "http://127.0.0.1:5173"
