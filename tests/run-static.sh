#!/usr/bin/env bash
# Static + unit verification for Pavitra OS. No root, no QEMU, no ISO build.
#   - shellcheck on every .sh and chroot hook
#   - python compile + self-test + pytest for the App Runner
#   - desktop-file-validate on .desktop files
#   - leak / insecure-pattern regression scan
set -uo pipefail
IFS=$'\n\t'

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_DIR" || exit 1

PASS=0; FAIL=0
ok()  { printf '  \033[0;32mPASS\033[0m %s\n' "$*"; PASS=$((PASS+1)); }
bad() { printf '  \033[0;31mFAIL\033[0m %s\n' "$*"; FAIL=$((FAIL+1)); }
sect(){ printf '\n== %s ==\n' "$*"; }
have(){ command -v "$1" >/dev/null 2>&1; }

mapfile -t SH < <(find . -path ./.git -prune -o \( -name '*.sh' -o -name '*.hook.chroot' \) -type f -print)
RUNNER="pavitra-os/pavitra-build/config/includes.chroot/usr/local/bin/pavitra-app-runner"

sect "shellcheck"
if have shellcheck; then
  for f in "${SH[@]}"; do
    if shellcheck -S warning -x "$f" >/tmp/sc.out 2>&1; then ok "$f"; else bad "$f"; cat /tmp/sc.out; fi
  done
else echo "  (shellcheck not installed — skipping)"; fi

sect "Python: App Runner"
if python3 -m py_compile "$RUNNER" 2>/tmp/py.out; then ok "py_compile"; else bad "py_compile"; cat /tmp/py.out; fi
if python3 "$RUNNER" --self-test >/tmp/st.out 2>&1; then ok "self-test"; else bad "self-test"; cat /tmp/st.out; fi
if have ruff; then
  if ruff check "$RUNNER" tests/ >/tmp/ruff.out 2>&1; then ok "ruff"; else bad "ruff"; cat /tmp/ruff.out; fi
else echo "  (ruff not installed — skipping)"; fi
if python3 -m pytest tests/ -q >/tmp/pt.out 2>&1; then ok "pytest ($(grep -oE '[0-9]+ passed' /tmp/pt.out | head -1))"; else bad "pytest"; tail -20 /tmp/pt.out; fi

sect "desktop-file-validate"
if have desktop-file-validate; then
  while IFS= read -r d; do
    if desktop-file-validate "$d" >/tmp/df.out 2>&1; then ok "$d"; else bad "$d"; cat /tmp/df.out; fi
  done < <(find . -name '*.desktop' -type f)
else echo "  (desktop-file-validate not installed — skipping)"; fi

sect "Leak & insecure-pattern scan"
scan() { # label  regex  pathspec...
  local label="$1" re="$2"; shift 2
  if git grep -nE "$re" -- "$@" >/tmp/lk.out 2>/dev/null; then bad "$label"; cat /tmp/lk.out; else ok "$label"; fi
}
# Build-machine home paths leak the developer's environment. The OS's own user
# (/home/pavitra) and the docs' generic /home/user placeholder are intentional.
if git grep -nE '/home/[a-z][a-z0-9_-]+|/Users/[a-z]' -- ':!*.png' ':!*.svg' ':!tests/run-static.sh' \
     | grep -vE '/home/(pavitra|user)\b' >/tmp/lk.out 2>/dev/null; then
  bad "no build-machine home paths"; cat /tmp/lk.out
else ok "no build-machine home paths (pavitra/user placeholders allowed)"; fi
scan "no personal identifiers" 'srmist|chandrabhayal|cb2117@' ':!tests/run-static.sh'
scan "no apt-key usage"        '\bapt-key\b' ':!tests/run-static.sh'
scan "no curl|sh piping"       'curl[^|]*\|[[:space:]]*(sudo[[:space:]]+)?(ba)?sh\b' ':!tests/run-static.sh'
scan "no AllowInsecure repos"  'AllowInsecureRepositories|Acquire::AllowInsecure' ':!tests/run-static.sh'
scan "no secret-looking keys"  'gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN (RSA|OPENSSH|EC) PRIVATE' ':!tests/run-static.sh'

sect "Result: $PASS passed, $FAIL failed"
[[ "$FAIL" -eq 0 ]]
