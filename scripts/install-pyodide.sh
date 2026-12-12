#!/usr/bin/env bash
set -euo pipefail

VERSION="315.0.0a3"
URL="https://github.com/pyodide/pyodide/releases/download/${VERSION}/pyodide-${VERSION}.tar.bz2"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
DEST_DIR="$PROJECT_DIR/docs/public/vendor/pyodide"

FILES=(
  pyodide.mjs
  pyodide.asm.mjs
  pyodide.asm.wasm
  python_stdlib.zip
  pyodide-lock.json
)

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

curl --fail --location --retry 3 "$URL" --output "$TMP_DIR/pyodide.tar.bz2"

tar -xjf "$TMP_DIR/pyodide.tar.bz2" \
  -C "$TMP_DIR" \
  --wildcards \
  --no-anchored \
  --transform='s|.*/||' \
  "${FILES[@]}"

for file in "${FILES[@]}"; do
  if [[ ! -s "$TMP_DIR/$file" ]]; then
    printf 'Error: required file not found in archive: %s\n' "$file" >&2
    exit 1
  fi
done

mkdir -p "$DEST_DIR"
for file in "${FILES[@]}"; do
  cp "$TMP_DIR/$file" "$DEST_DIR/$file"
done

printf 'Pyodide %s installed in %s\n' "$VERSION" "$DEST_DIR"
