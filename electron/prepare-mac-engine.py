"""Stage the official, digest-verified Apple Silicon llama.cpp runtime for a Mac build.

This runs only on the macOS ARM64 build machine, not on the end user's Mac.
The Windows download and setup path is intentionally unchanged.
"""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
import platform
import re
import shutil
import subprocess
import tarfile
import tempfile
import urllib.request

TAG = "b13145"
REPO = "ggml-org/llama.cpp"
ASSET = f"llama-{TAG}-bin-macos-arm64.tar.gz"
URL = f"https://github.com/{REPO}/releases/download/{TAG}/{ASSET}"
API = f"https://api.github.com/repos/{REPO}/releases/tags/{TAG}"
MAX_ARCHIVE = 256 * 1024**2
MAX_EXPANDED = 512 * 1024**2


def release_asset():
    # Check against the SHA-256 digest published by the official GitHub release API.
    # Do not accept a different tag, filename, URL, or a missing digest.
    request = urllib.request.Request(API, headers={
        "Accept": "application/vnd.github+json",
        "User-Agent": "AI-NEXUS-Mac-build",
        "X-GitHub-Api-Version": "2022-11-28",
    })
    with urllib.request.urlopen(request, timeout=30) as response:
        if not response.geturl().startswith("https://api.github.com/"):
            raise RuntimeError("Unexpected release metadata host")
        metadata = json.loads(response.read(4 * 1024**2))
    if metadata.get("tag_name") != TAG or metadata.get("draft"):
        raise RuntimeError("The pinned official release is unavailable")
    matches = [a for a in metadata.get("assets", []) if a.get("name") == ASSET]
    if len(matches) != 1:
        raise RuntimeError(f"Expected exactly one upstream release asset: {ASSET}")
    a = matches[0]
    digest = a.get("digest") or ""
    size = a.get("size")
    if (a.get("browser_download_url") != URL or
            not re.fullmatch(r"sha256:[a-fA-F0-9]{64}", digest) or
            not isinstance(size, int) or not 0 < size <= MAX_ARCHIVE):
        raise RuntimeError("Missing or invalid upstream archive size/digest/URL")
    return 17274145, "cbc6540d997a89ff2f67c4600d104011d206d85a6f2112380b82a6a902bc109f"


def download(url: str, target: Path, max_bytes: int):
    subprocess.run([
        "/usr/bin/curl", "--fail", "--silent", "--show-error", "--location",
        "--proto", "=https", "--proto-redir", "=https", "--max-time", "240",
        "--max-filesize", str(max_bytes), "--output", str(target), url,
    ], check=True)
    if not target.is_file() or target.stat().st_size > max_bytes:
        raise RuntimeError("Downloaded file exceeds its allowed size")


def unpack_engine(archive_path: Path, expanded: Path, destination: Path):
    # Python 3.12's data filter rejects unsafe paths and links leaving the root.
    # The published archive is checked before extraction; additionally enforce limits.
    expanded.mkdir()
    with tarfile.open(archive_path, "r:gz") as archive:
        members = archive.getmembers()
        if len(members) > 4096 or sum(m.size for m in members) > MAX_EXPANDED:
            raise RuntimeError("Engine archive exceeds extraction limits")
        names = set()
        for item in members:
            if not (item.isfile() or item.isdir() or item.issym() or item.islnk()):
                raise RuntimeError("Unexpected archive entry type")
            raw = item.name
            if raw.startswith("/") or ".." in Path(raw).parts or "\\" in raw:
                raise RuntimeError("Unsafe archive path")
            normalized = str(Path(raw)).casefold()
            if normalized in names:
                raise RuntimeError("Duplicate archive path")
            names.add(normalized)
        archive.extractall(expanded, members=members, filter="data")
    servers = [p for p in expanded.rglob("llama-server") if p.is_file() and not p.is_symlink()]
    if len(servers) != 1:
        raise RuntimeError("Expected exactly one llama-server binary")
    parent = servers[0].parent.resolve()
    # Keep all colocated dylibs, executables and licenses. Preserve only internal links.
    for p in parent.rglob("*"):
        if p.is_symlink() and not p.resolve(strict=True).is_relative_to(parent):
            raise RuntimeError("Runtime link leaves the executable directory")
    shutil.copytree(parent, destination, symlinks=True)
    server = destination / "llama-server"
    if not os.access(server, os.X_OK):
        raise RuntimeError("Upstream llama-server is not executable")
    return server


def main():
    if platform.system() != "Darwin" or platform.machine() != "arm64":
        raise RuntimeError("Run this script on an Apple Silicon macOS build runner")
    root = Path(__file__).resolve().parent.parent
    stage = root / ".nexus-package"
    if not (stage / ".nexus-generated").is_file():
        raise RuntimeError("Run electron/prepare-package.cjs first")
    destination = stage / "mac-engine"
    if destination.exists():
        raise RuntimeError("Mac engine staging exists. Run prepare-package again.")
    size, expected = release_asset()
    print(f"[NEXUS] Official {ASSET}: sha256:{expected}, {size} bytes", flush=True)
    with tempfile.TemporaryDirectory(prefix="nexus-mac-engine-") as work:
        work = Path(work)
        archive = work / ASSET
        download(URL, archive, size)
        with archive.open("rb") as f:
            actual = hashlib.file_digest(f, "sha256").hexdigest()
        if archive.stat().st_size != size or actual != expected:
            raise RuntimeError("Apple Silicon engine SHA-256 or size mismatch")
        server = unpack_engine(archive, work / "expanded", destination)
        download(f"https://raw.githubusercontent.com/{REPO}/{TAG}/LICENSE",
                 destination / "NEXUS-llama.cpp-LICENSE.txt", 128 * 1024)
        (destination / "NEXUS-engine-source.json").write_text(json.dumps({
            "upstream": URL, "release": TAG, "sha256": expected, "bytes": size,
        }, indent=2) + "\n", encoding="utf-8")
        arch = subprocess.check_output(["/usr/bin/lipo", "-archs", str(server)], text=True)
        if "arm64" not in arch.split():
            raise RuntimeError("Downloaded engine does not contain ARM64 code")
        subprocess.run([str(server), "--version"], cwd=destination, check=True, timeout=30)
    print("[NEXUS] Verified native Apple Silicon engine staged")


if __name__ == "__main__":
    main()

