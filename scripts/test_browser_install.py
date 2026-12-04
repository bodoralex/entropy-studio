"""Test offline installation and repair using the pinned Chromium npm archive."""
import argparse
import os
from pathlib import Path
import subprocess
import sys
import tempfile

INSTALLER = Path(__file__).with_name("install-test-chromium.py")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as work:
        env = dict(os.environ, XDG_CACHE_HOME=work)
        command = [sys.executable, str(INSTALLER), "--archive"]
        result = subprocess.check_output([*command, args.archive], env=env, text=True)
        binary = Path(result.strip().splitlines()[-1])
        shader = binary.with_name("libvk_swiftshader.so")
        shader_size = shader.stat().st_size
        shader.unlink()
        original = binary.stat()
        broken = Path(work) / "incomplete.tgz"
        broken.write_bytes(b"partial download")
        rejection = subprocess.run([*command, broken], env=env, capture_output=True, text=True)
        assert rejection.returncode and "Checksum mismatch" in rejection.stderr
        assert original.st_ino == binary.stat().st_ino and not shader.exists()
        with subprocess.Popen([*command, args.archive], env=env) as first:
            subprocess.run([*command, args.archive], env=env, check=True)
            assert first.wait() == 0
        assert shader.stat().st_size == shader_size > 0
        # A complete cache can start without the original archive or a network request.
        repaired = binary.stat()
        subprocess.run([*command, Path(work) / "missing.tgz"], env=env, check=True)
        assert repaired.st_ino == binary.stat().st_ino
        subprocess.run([binary, "--version"], check=True)
    print("PASS offline install, checksum rejection, concurrent repair and cache reuse")


if __name__ == "__main__":
    main()
