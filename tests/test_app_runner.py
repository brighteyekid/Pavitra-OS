"""Security and classifier tests for the Pavitra App Runner.

The launcher ships without a .py extension (it is installed to
/usr/local/bin/pavitra-app-runner), so we load it by path. These tests need
no X11/GTK — only the import-safe pure functions are exercised.
"""
import importlib.machinery
import importlib.util
import os
import sys
import zipfile
from pathlib import Path

import pytest

RUNNER = (
    Path(__file__).resolve().parents[1]
    / "pavitra-os/pavitra-build/config/includes.chroot/usr/local/bin/pavitra-app-runner"
)

_loader = importlib.machinery.SourceFileLoader("pavitra_app_runner", str(RUNNER))
spec = importlib.util.spec_from_loader("pavitra_app_runner", _loader)
par = importlib.util.module_from_spec(spec)
sys.modules["pavitra_app_runner"] = par  # let @dataclass resolve the module
_loader.exec_module(par)


# ── magic-byte classifier ────────────────────────────────────────────────────
def write(tmp_path, name, data: bytes) -> str:
    p = tmp_path / name
    p.write_bytes(data)
    return str(p)


@pytest.mark.parametrize(
    "name,data,expected",
    [
        ("a.exe", b"MZ\x90\x00" + b"\x00" * 60, par.WINDOWS),
        ("ole.msi", b"\xd0\xcf\x11\xe0" + b"\x00" * 60, par.WINDOWS),
        ("a64", b"\x7fELF\x02" + b"\x00" * 59, par.ELF64),
        ("a32", b"\x7fELF\x01" + b"\x00" * 59, par.ELF32),
        ("a.AppImage", b"\x7fELF\x02\x01\x01\x00AI\x02" + b"\x00" * 52, par.APPIMAGE),
        ("a.deb", b"!<arch>\ndebian-binary   " + b"\x00" * 40, par.DEB),
        ("macho32", b"\xfe\xed\xfa\xce" + b"\x00" * 60, par.MACOS),
        ("macho64", b"\xcf\xfa\xed\xfe" + b"\x00" * 60, par.MACOS),
        ("fat", b"\xca\xfe\xba\xbe" + b"\x00" * 60, par.MACOS),
        ("spoof.exe", b"#!/bin/sh\necho pwned\n", par.UNKNOWN),
        ("arch.a", b"!<arch>\nrandommember  " + b"\x00" * 40, par.UNKNOWN),
    ],
)
def test_classify_magic_over_extension(tmp_path, name, data, expected):
    assert par.classify(write(tmp_path, name, data)) == expected


def test_apk_requires_manifest(tmp_path):
    good = tmp_path / "real.apk"
    with zipfile.ZipFile(good, "w") as zf:
        zf.writestr("AndroidManifest.xml", "x")
    assert par.classify(str(good)) == par.ANDROID

    bad = tmp_path / "fake.apk"
    with zipfile.ZipFile(bad, "w") as zf:
        zf.writestr("readme.txt", "x")
    assert par.classify(str(bad)) == par.UNKNOWN


def test_macos_app_bundle(tmp_path):
    app = tmp_path / "My.app"
    (app / "Contents").mkdir(parents=True)
    (app / "Contents" / "Info.plist").write_text("<plist/>")
    assert par.classify(str(app)) == par.MACOS

    notapp = tmp_path / "Plain.app"
    notapp.mkdir()
    assert par.classify(str(notapp)) == par.UNKNOWN


# ── URI / path parsing ───────────────────────────────────────────────────────
def test_parse_plain_and_file_uri(tmp_path):
    p = tmp_path / "ok.exe"
    p.write_bytes(b"MZ")
    assert par.parse_drop_path(str(p)) == str(p)
    uri = "file://" + str(p).replace(" ", "%20")
    assert par.parse_drop_path(uri) == str(p)


@pytest.mark.parametrize(
    "raw",
    [
        "https://evil.com/a.exe",
        "file:///tmp/bad%00.exe",
        "ftp://host/a.deb",
        "",
        "file://remotehost/tmp/a.exe",
    ],
)
def test_parse_rejects_hostile(raw):
    with pytest.raises(par.AppRunnerError):
        par.parse_drop_path(raw)


def test_parse_missing_file(tmp_path):
    with pytest.raises(par.AppRunnerError):
        par.parse_drop_path(str(tmp_path / "nope.exe"))


# ── command building: argv only, no shell, absolute paths ────────────────────
@pytest.mark.parametrize(
    "name",
    ["a;id;.exe", "$(reboot).deb", "`id`.apk", "foo bar's (1).exe", "--version.elf", "x|y&z.exe"],
)
def test_build_command_is_literal_argv(tmp_path, name):
    p = write(tmp_path, name, b"\x7fELF\x02" + b"\x00" * 59)
    path = par.parse_drop_path(p)
    cmd = par.build_command(path, par.ELF64)
    assert cmd == [path]
    assert cmd[0].startswith("/")  # absolute → never read as a flag


def test_build_command_rejects_relative():
    with pytest.raises(par.AppRunnerError):
        par.build_command("relative/path.exe", par.WINDOWS)


def test_build_command_layers(tmp_path):
    p = par.parse_drop_path(write(tmp_path, "x.exe", b"MZ"))
    assert par.build_command(p, par.WINDOWS) == ["run-windows-app", p]
    assert par.build_command(p, par.MACOS) == ["run-macos-app", p]
    assert par.build_command(p, par.ANDROID) == ["waydroid", "app", "install", p]


# ── runtime readiness / preflight ────────────────────────────────────────────
def test_missing_runtimes_mocked(monkeypatch):
    monkeypatch.setattr(par.shutil, "which", lambda _b: None)
    assert par.missing_runtimes(par.WINDOWS) == ["wine"]
    # Android needs waydroid AND a compositor (cage|weston) → two groups.
    assert par.missing_runtimes(par.ANDROID) == ["waydroid", "cage"]
    assert par.missing_runtimes(par.ELF64) == []


def test_preflight_unknown_raises(tmp_path):
    p = write(tmp_path, "weird.xyz", b"random")
    with pytest.raises(par.AppRunnerError):
        par.preflight(p, par.UNKNOWN)


def test_preflight_non_executable_elf(tmp_path, monkeypatch):
    p = write(tmp_path, "tool", b"\x7fELF\x02" + b"\x00" * 59)
    os.chmod(p, 0o644)
    with pytest.raises(par.AppRunnerError, match="executable"):
        par.preflight(p, par.ELF64)


def test_preflight_missing_runtime_is_actionable(tmp_path, monkeypatch):
    monkeypatch.setattr(par.shutil, "which", lambda _b: None)
    p = write(tmp_path, "x.exe", b"MZ")
    with pytest.raises(par.AppRunnerError, match="Wine"):
        par.preflight(p, par.WINDOWS)


def test_self_test_passes():
    assert par.self_test() == 0
