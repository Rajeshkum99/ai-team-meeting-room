#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT_EXE="$SCRIPT_DIR/AI-Team-Meeting-Room-Setup.exe"

cd "$SCRIPT_DIR"
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build \
  -trimpath \
  -ldflags="-s -w -H=windowsgui" \
  -o "$OUT_EXE" \
  .

file "$OUT_EXE"
ls -lh "$OUT_EXE"
