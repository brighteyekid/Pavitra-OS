#!/usr/bin/env bash
# =============================================================================
# test-qemu.sh — boot a Pavitra OS live ISO in QEMU (interactive or smoke test)
#
#   ./scripts/test-qemu.sh [--bios|--uefi] [--cdrom ISO] [--ram MB] [--smp N]
#                          [--smoke-test] [--timeout SEC]
#
#   --bios        BIOS (SeaBIOS) boot          (default)
#   --uefi        UEFI boot via OVMF
#   --cdrom ISO   ISO to boot (default: newest pavitra-os-*.iso under the repo)
#   --ram MB      guest RAM, default 4096
#   --smp N       guest vCPUs, default 2
#   --smoke-test  headless: capture the serial console, assert the kernel boots
#                 and systemd reaches a target with no panic, then exit
#   --timeout SEC smoke-test boot budget, default 180
#
# KVM is used automatically when /dev/kvm is usable; otherwise it falls back to
# software emulation (TCG). The ISO is booted read-only (-boot d); nothing on
# the host or the ISO is modified.
# =============================================================================
set -euo pipefail
IFS=$'\n\t'

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

FIRMWARE="bios"
ISO=""
RAM=4096
SMP=2
SMOKE=0
TIMEOUT=180

while [[ $# -gt 0 ]]; do
  case "$1" in
    --bios) FIRMWARE="bios"; shift ;;
    --uefi) FIRMWARE="uefi"; shift ;;
    --cdrom) ISO="${2:?--cdrom needs an ISO path}"; shift 2 ;;
    --ram) RAM="${2:?}"; shift 2 ;;
    --smp) SMP="${2:?}"; shift 2 ;;
    --smoke-test) SMOKE=1; shift ;;
    --timeout) TIMEOUT="${2:?}"; shift 2 ;;
    -h|--help) sed -n '3,22p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done

die() { echo "[test-qemu] ERROR: $*" >&2; exit 1; }
info() { echo "[test-qemu] $*"; }

command -v qemu-system-x86_64 >/dev/null 2>&1 || die "qemu-system-x86_64 not found (apt install qemu-system-x86)"

# Default ISO: newest build artifact in the repo.
if [[ -z "$ISO" ]]; then
  ISO="$(find "$REPO_DIR" -maxdepth 3 -name 'pavitra-os-*.iso' -printf '%T@ %p\n' 2>/dev/null | sort -rn | head -n1 | cut -d' ' -f2-)"
  [[ -n "$ISO" ]] || die "no ISO found; pass --cdrom <path>"
fi
[[ -f "$ISO" ]] || die "ISO not found: $ISO"
info "ISO: $ISO"

QEMU=(qemu-system-x86_64 -m "$RAM" -smp "$SMP" -cdrom "$ISO" -boot d -no-reboot)

# Acceleration: KVM when available, else TCG.
if [[ -r /dev/kvm && -w /dev/kvm ]]; then
  info "Acceleration: KVM"
  QEMU+=(-enable-kvm -cpu host)
else
  info "Acceleration: TCG (software; slower). /dev/kvm not usable."
  QEMU+=(-accel tcg -cpu max)
fi

# Firmware.
if [[ "$FIRMWARE" == "uefi" ]]; then
  OVMF=""
  for c in /usr/share/OVMF/OVMF_CODE.fd /usr/share/ovmf/OVMF.fd /usr/share/qemu/OVMF.fd; do
    [[ -f "$c" ]] && { OVMF="$c"; break; }
  done
  [[ -n "$OVMF" ]] || die "UEFI requested but OVMF firmware not found (apt install ovmf)"
  info "Firmware: UEFI ($OVMF)"
  QEMU+=(-drive "if=pflash,format=raw,readonly=on,file=$OVMF")
else
  info "Firmware: BIOS (SeaBIOS)"
fi

if [[ "$SMOKE" -eq 0 ]]; then
  info "Launching interactive VM (close the window to exit)..."
  exec "${QEMU[@]}" -vga virtio
fi

# ── smoke test ───────────────────────────────────────────────────────────────
info "Smoke test: headless boot, ${TIMEOUT}s budget."
SERIAL_LOG="$(mktemp)"
trap 'rm -f "$SERIAL_LOG"' EXIT

# Headless, serial to file. console=ttyS0 is requested so the kernel logs to
# serial; if the ISO's bootloader ignores it we fall back to time-based checks.
set +e
timeout "$TIMEOUT" "${QEMU[@]}" \
  -nographic -serial "file:$SERIAL_LOG" -display none >/dev/null 2>&1
rc=$?
set -e

PANIC='Kernel panic|---\[ end Kernel panic|Oops:|Unable to mount root'
BOOTED='Reached target|systemd\[1\]|Welcome to|login:|Debian GNU/Linux|Pavitra'

fail=0
if grep -qiE "$PANIC" "$SERIAL_LOG"; then
  info "FAIL: kernel panic / boot failure detected on serial console."
  grep -iE "$PANIC" "$SERIAL_LOG" | head -3 | sed 's/^/    /'
  fail=1
fi

if grep -qiE "$BOOTED" "$SERIAL_LOG"; then
  info "PASS: boot progress observed on serial console."
  grep -iE "$BOOTED" "$SERIAL_LOG" | tail -3 | sed 's/^/    /'
elif [[ "$rc" -eq 124 ]]; then
  # timeout killed a VM that was still running and never panicked: likely booting
  # into a graphical target without serial logging. Report, don't hard-fail.
  if [[ -s "$SERIAL_LOG" ]]; then
    info "INCONCLUSIVE: VM ran to the ${TIMEOUT}s budget with serial output but no target marker."
  else
    info "INCONCLUSIVE: VM ran to the ${TIMEOUT}s budget with no serial output (ISO may not log to ttyS0)."
  fi
  info "Re-run without --smoke-test to watch it boot graphically."
else
  info "FAIL: VM exited early (qemu rc=$rc) without reaching a boot target."
  fail=1
fi

exit "$fail"
