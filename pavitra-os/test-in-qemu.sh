#!/usr/bin/env bash
# Backward-compatible wrapper. The QEMU harness now lives at scripts/test-qemu.sh.
set -euo pipefail
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec "$REPO_DIR/scripts/test-qemu.sh" "$@"
