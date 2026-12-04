"""Install a pinned test-only Chromium on Linux x86-64 when Playwright cannot download one."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import tarfile
import tempfile

VERSION = "158.0.0"
BROWSER_VERSION = "Chromium 158.0.8127.0"
ARCHIVE_SHA256 = "216d1badc4df6595fd12a5fc4553f78e041a5c24eee313a251d35b63a1737ed4"
SHADER_FILES = ("libEGL.so", "libGLESv2.so", "libvk_swiftshader.so", "libvulkan.so.1", "vk_swiftshader_icd.json")
CACHE = Path(os.environ.get("XDG_CACHE_HOME", Path.home() / ".cache")) / "entropy-studio"
TARGET = CACHE / f"chromium-{VERSION}"
DECOMPRESS = """
const fs = require('node:fs');
const {pipeline} = require('node:stream/promises');
const {createBrotliDecompress} = require('node:zlib');
pipeline(fs.createReadStream(process.argv[1]), createBrotliDecompress(), fs.createWriteStream(process.argv[2]))
  .catch(error => { console.error(error); process.exitCode = 1; });
"""


def decompress(package, member, output, folder):
    compressed = folder / Path(member).name
    with package.extractfile(member) as source, compressed.open("wb") as target:
        shutil.copyfileobj(source, target)
    subprocess.run(["node", "-e", DECOMPRESS, str(compressed), str(output)], check=True)
    compressed.unlink()


def ready(directory):
    if not all((directory / name).is_file() and (directory / name).stat().st_size
               for name in SHADER_FILES):
        return False
    try:
        version = subprocess.run([directory / "chromium", "--version"], capture_output=True,
                                 text=True, timeout=10)
        return version.returncode == 0 and version.stdout.strip() == BROWSER_VERSION
    except (OSError, subprocess.TimeoutExpired):
        return False


def install(archive):
    if ready(TARGET):
        return
    with tempfile.TemporaryDirectory(dir=CACHE) as temporary:
        work = Path(temporary)
        output = work / "browser"
        output.mkdir()
        if archive is None:
            result = subprocess.check_output(["npm", "pack", f"@sparticuz/chromium@{VERSION}", "--json",
                                              "--pack-destination", str(work)], text=True)
            archive = work / json.loads(result)[0]["filename"]
        digest = hashlib.sha256()
        with archive.open("rb") as source:
            for chunk in iter(lambda: source.read(1024 * 1024), b""):
                digest.update(chunk)
        if digest.hexdigest() != ARCHIVE_SHA256:
            raise SystemExit(f"Checksum mismatch for the pinned Chromium {VERSION} package.")
        with tarfile.open(archive, "r:gz") as package:
            decompress(package, "package/bin/chromium.br", output / "chromium", work)
            shaders = work / "swiftshader.tar"
            decompress(package, "package/bin/swiftshader.tar.br", shaders, work)
            with tarfile.open(shaders) as files:
                for name in SHADER_FILES:
                    member = next(m for m in files.getmembers() if m.isfile() and Path(m.name).name == name)
                    with files.extractfile(member) as source, (output / name).open("wb") as target:
                        shutil.copyfileobj(source, target)
        (output / "chromium").chmod(0o755)
        if not ready(output):
            raise SystemExit("The staged Chromium installation is incomplete or cannot start.")
        if TARGET.exists():
            for name in (*SHADER_FILES, "chromium"):
                os.replace(output / name, TARGET / name)
        else:
            output.rename(TARGET)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, help="Local copy of the pinned npm package for offline installation")
    args = parser.parse_args()
    if platform.system() != "Linux" or platform.machine() != "x86_64":
        raise SystemExit("Install Playwright Chromium for this platform or set CHROMIUM_PATH.")
    import fcntl
    CACHE.mkdir(parents=True, exist_ok=True)
    with (CACHE / f"chromium-{VERSION}.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        install(args.archive)
    print(TARGET / "chromium")


if __name__ == "__main__":
    main()
