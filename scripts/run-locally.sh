#!/usr/bin/env bash
set -euo pipefail

PROJECT_PARENT="$(dirname "$PROJECT_DIR")"

cd "$PROJECT_PARENT"
python3 -m http.server 8080
