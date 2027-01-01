<div align="center">
  <img src="pavitra-os/assets/logo.png" width="140" alt="Pavitra OS Logo" />
  <h1>Pavitra OS</h1>
  <p><strong>Run Everything. Pure Linux.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/version-1.0-blue?style=flat-square" alt="version">
    <img src="https://img.shields.io/badge/base-Debian%2012%20Bookworm-red?style=flat-square" alt="base">
    <img src="https://img.shields.io/badge/license-GPL--2.0-green?style=flat-square" alt="license">
    <img src="https://img.shields.io/badge/arch-x86__64-lightgrey?style=flat-square" alt="arch">
  </p>

  <p>
    A custom Linux distribution that lets you run Windows, macOS, Debian, and native Linux applications — all from one machine, with zero compromise on control.
  </p>
</div>

---

## What is Pavitra OS?

Pavitra OS is a custom live operating system built on **Debian 12 Bookworm**. It ships multiple application runtimes out of the box so you can run software from several ecosystems on a pure, open-source Linux foundation. The **Pavitra App Runner** detects a file's real format from its magic bytes and hands it to the right runtime — drag-and-drop or `pavitra-app-runner <file>`.

| Ecosystem | Runtime | Status | CLI |
|---|---|---|---|
| **Linux ELF** (32/64-bit) | Native loader | Shipped | `./binary` |
| **Debian** `.deb` | `gdebi` / APT | Shipped | `install-deb package.deb` |
| **AppImage** | `binfmt` + FUSE | Shipped | `appimage-run App.AppImage` |
| **Windows** `.exe` / `.msi` | Wine (winehq-stable) | Shipped | `run-windows-app program.exe` |
| **macOS** `.app` / Mach-O | Darling (built from source) | Partial — CLI/Foundation workloads; no full GUI/Cocoa | `run-macos-app App.app` |
| **Android** `.apk` | Waydroid (Wayland, run nested on X11) | Supported by App Runner; **not preinstalled** — run `sudo waydroid init` first | via App Runner |

> Honest scope: Wine, `.deb`, AppImage and native ELF are installed and exercised by the build. Darling is compiled from source and covers a useful subset of macOS (no guarantee for closed Cocoa GUI apps). Waydroid is wired into the App Runner but is not shipped in the default image — the runner tells you exactly what to install when a `.apk` is dropped.

## Architecture

```
            drag a file  ──▶  Pavitra App Runner (Python/GTK3)
                                     │  classify by magic bytes, not extension
                                     │  build an argv list (never a shell string)
         ┌───────────┬───────────┬──┴────────┬───────────┬────────────┐
         ▼           ▼           ▼            ▼           ▼            ▼
      ELF 32/64    .deb       AppImage      .exe        .app        .apk
      native     gdebi/APT   binfmt+FUSE    Wine       Darling     Waydroid
         └───────────┴───────────┴───────────┴───────────┴────────────┘
                                     │
                           Debian 12 Bookworm base
                    XFCE4 · LightDM · GRUB · systemd · PipeWire · UFW
```

---

## Features

- **Zero friction compatibility** — drag any app onto the Pavitra App Runner and it auto-detects the format and launches it
- **XFCE4 desktop** — lightweight, fast, and fully themed
- **Pre-installed suite** — Firefox, LibreOffice, GIMP, VLC, Thunar, XFCE Terminal
- **Flatpak + Flathub** — access thousands of apps from GNOME Software
- **UFW firewall** — enabled by default, deny-incoming / allow-outgoing
- **zram compressed swap** — 50% RAM compression with LZ4 for better performance
- **Unattended security updates** — Debian security repository only
- **Custom Plymouth boot splash** — Pavitra branded boot animation
- **Custom GRUB theme** — styled BIOS boot menu

---

## Screenshots

> Boot into the GRUB menu, through Plymouth, to the XFCE4 desktop.

| GRUB Menu | Plymouth Splash | Desktop |
|---|---|---|
| *BIOS boot menu with Pavitra theme* | *Sacred geometry animated logo* | *XFCE4 with Pavitra wallpaper* |

---

## Building from Source

**Host:** a Debian 12 (Bookworm) amd64 machine with ~30 GB free and `sudo`. Install the toolchain:

```bash
sudo apt-get update
sudo apt-get install -y live-build xorriso grub-pc-bin grub-efi-amd64-bin \
    mtools dosfstools squashfs-tools debootstrap qemu-system-x86 ovmf
```

`qemu-system-x86` and `ovmf` are only needed for `scripts/test-qemu.sh`.

### 1. Set up the build environment

```bash
git clone https://github.com/brighteyekid/Pavitra-OS.git
cd Pavitra-OS
sudo bash pavitra-os/setup-build-env.sh
```

### 2. Build the branded, bootable ISO — one command (~45-90 min)

```bash
sudo bash pavitra-os/build-base.sh --clean
```

That single command does everything: it bootstraps the Debian root filesystem, installs all five compatibility layers, bakes in the branding (GRUB boot theme, Plymouth splash, LightDM greeter, wallpaper, `os-release`), and assembles a **BIOS + UEFI bootable** `pavitra-os/pavitra-os-1.0-amd64.iso` with a `SHA256SUMS` beside it.

`--clean` forces a fresh bootstrap so every branding and compatibility hook re-runs (leave it off only to iterate on an existing chroot). To build without the macOS (Darling) layer on a storage-constrained host (~12 GB less):

```bash
sudo PAVITRA_SKIP_DARLING=1 bash pavitra-os/build-base.sh --clean
```

### 3. Verify the image

```bash
cd pavitra-os && sha256sum -c SHA256SUMS
```

### 4. Boot-test in QEMU

```bash
# Interactive window (BIOS by default, or --uefi):
./scripts/test-qemu.sh --bios --cdrom pavitra-os/pavitra-os-1.0-amd64.iso

# Headless pass/fail smoke test for CI / scripts:
./scripts/test-qemu.sh --smoke-test --cdrom pavitra-os/pavitra-os-1.0-amd64.iso
```

KVM is used automatically when `/dev/kvm` is available, otherwise it falls back to
software emulation. The ISO is booted read-only; nothing is written to it.

## Testing the source (no build, no root)

```bash
bash tests/run-static.sh     # shellcheck, App Runner self-test + pytest,
                             # desktop-file-validate, leak/insecure-pattern scan
```

This is what CI runs on every push and pull request.

---

## Repository Structure

```
Pavitra-OS/
├── pavitra-os/
│   ├── assets/                    Brand assets (logo, wallpaper)
│   ├── pavitra-build/
│   │   └── config/
│   │       ├── hooks/             live-build chroot hooks
│   │       │   ├── app-runner-setup.hook.chroot App Runner install + self-test
│   │       │   ├── desktop-setup.hook.chroot   XFCE4, LightDM, user setup
│   │       │   ├── wine-setup.hook.chroot       Wine installation
│   │       │   ├── darling-setup.hook.chroot    macOS compat layer
│   │       │   └── linux-compat.hook.chroot     AppImage, ELF, .deb compat
│   │       ├── package-lists/     APT package lists for live-build
│   │       ├── archives/          Custom APT sources
│   │       ├── apt/               APT configuration
│   │       └── includes.chroot/   Files overlaid into the image
│   │           └── usr/local/bin/pavitra-app-runner   Format-detecting launcher
│   ├── build-base.sh              One-command build: bootstrap → branding → bootable ISO
│   ├── build-final-iso.sh         (legacy) separate ISO generation — build-base.sh now does this
│   ├── inject-branding.sh         (legacy) post-build squashfs branding — now baked into chroot hooks
│   ├── rebuild-iso-branded.sh     (legacy) lightweight ISO rebuild after branding
│   ├── setup-build-env.sh         Host dependency installer
│   └── test-in-qemu.sh            Wrapper → scripts/test-qemu.sh
├── scripts/
│   └── test-qemu.sh               QEMU boot / headless smoke-test harness
├── tests/
│   ├── run-static.sh              Static + unit suite (CI entrypoint)
│   └── test_app_runner.py         App Runner pytest suite
├── .github/workflows/             CI (static+unit) and ISO build
├── docs/                          End-user documentation
│   ├── getting-started.txt
│   ├── faq.txt
│   ├── changelog.txt
│   ├── windows-compat.txt
│   ├── macos-compat.txt
│   └── ...
├── website/                       Official landing page
│   ├── index.html
│   └── style.css
└── LICENSE
```

---

## Default Credentials

| Field | Value |
|---|---|
| Username | `pavitra` |
| Password | `pavitra` |

> These are **live-session defaults** for a throwaway demo image, and the account
> has passwordless `sudo`. Treat any running instance as untrusted until you
> change the password (`passwd`) — and do so immediately if you install to disk or
> expose the machine to a network.

---

## Default Applications

| App | Purpose |
|---|---|
| Firefox ESR | Web browser |
| LibreOffice | Office suite |
| GIMP | Image editing |
| VLC | Media player |
| Thunar | File manager |
| XFCE4 Terminal | Terminal emulator |
| GParted | Disk partitioning |
| GNOME Software | App store (Flatpak) |

---

## Technical Details

- **Base:** Debian GNU/Linux 12 (Bookworm)
- **Kernel:** 6.1.0-48-amd64
- **Desktop:** XFCE4
- **Display Manager:** LightDM + GTK Greeter
- **Boot:** BIOS/MBR via GRUB 2 (hybrid ISO; UEFI bootable in QEMU via OVMF — `test-qemu.sh --uefi`)
- **ISO Format:** ISO 9660 Level 3 (supports files >4GB)
- **Compression:** xz (squashfs)
- **Build Tool:** live-build (Debian)
- **Wine Version:** 9.x (winehq-stable)
- **Darling:** Built from source (macOS/Darwin API layer)

---

## Contributing

Pull requests welcome. For major changes, open an issue first.

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/my-fix`
3. Commit: `git commit -m 'Add my fix'`
4. Push: `git push origin feature/my-fix`
5. Open a Pull Request

---

## License

GPL-2.0. See [LICENSE](LICENSE) for details.

Pavitra OS does not include any proprietary code from Apple, Microsoft, or any other company. Wine and Darling are open-source reimplementations of their respective APIs.
