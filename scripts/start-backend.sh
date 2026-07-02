#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEV_SERVER="$ROOT/server/dev_server.py"
MODE="${1:-dev}"

if [[ "$MODE" == "full" ]]; then
  BACKEND_ROOT="${EMOTIONAL_CHAT_ROOT:-$(dirname "$ROOT")/emotional_chat}"
  if [[ ! -d "$BACKEND_ROOT" ]]; then
    echo "emotional_chat not found at: $BACKEND_ROOT"
    echo "Set EMOTIONAL_CHAT_ROOT or use: ./scripts/start-backend.sh dev"
    exec python "$DEV_SERVER"
  fi
  cd "$BACKEND_ROOT"
  export PYTHONUTF8=1
  export PROJECT_ROOT="$BACKEND_ROOT"
  export LANGCHAIN_TRACING_V2=false
  if [[ -x "$BACKEND_ROOT/.venv/bin/python" ]]; then
    exec "$BACKEND_ROOT/.venv/bin/python" run_backend.py
  fi
  exec python run_backend.py
fi

cd "$ROOT"
export PYTHONUTF8=1
exec python "$DEV_SERVER"
