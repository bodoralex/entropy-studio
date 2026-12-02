"""Install a pinned test-only Chromium on Linux x86-64 when Playwright cannot download one."""
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import tarfile
import tempfile

VERSION = "158.0.0"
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


def main():
    if platform.system() != "Linux" or platform.machine() != "x86_64":
        raise SystemExit("Install Playwright Chromium for this platform or set CHROMIUM_PATH.")
    if (TARGET / "chromium").is_file():
        subprocess.run([str(TARGET / "chromium"), "--version"], check=True)
        print(TARGET / "chromium")
        return
    CACHE.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=CACHE) as temporary:
        work = Path(temporary)
        output = work / "browser"
        output.mkdir()
        result = subprocess.check_output(["npm", "pack", f"@sparticuz/chromium@{VERSION}", "--json",
                                          "--pack-destination", str(work)], text=True)
        archive = work / json.loads(result)[0]["filename"]
        with tarfile.open(archive, "r:gz") as package:
            decompress(package, "package/bin/chromium.br", output / "chromium", work)
            shaders = work / "swiftshader.tar"
            decompress(package, "package/bin/swiftshader.tar.br", shaders, work)
            with tarfile.open(shaders) as files:
                for name in ("libEGL.so", "libGLESv2.so", "libvk_swiftshader.so", "libvulkan.so.1", "vk_swiftshader_icd.json"):
                    member = next(m for m in files.getmembers() if m.isfile() and Path(m.name).name == name)
                    with files.extractfile(member) as source, (output / name).open("wb") as target:
                        shutil.copyfileobj(source, target)
        (output / "chromium").chmod(0o755)
        subprocess.run([str(output / "chromium"), "--version"], check=True)
        try:
            output.rename(TARGET)
        except FileExistsError:
            subprocess.run([str(TARGET / "chromium"), "--version"], check=True)
    print(TARGET / "chromium")


if __name__ == "__main__":
    main()
