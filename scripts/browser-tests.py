"""Run the offline Chromium suites against a freshly built studio."""
import argparse
import asyncio
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(os.environ.get("XDG_CACHE_HOME", Path.home() / ".cache")) / "entropy-studio"
FALLBACK = CACHE / "chromium-158.0.0" / "chromium"


def working_binary(candidate):
    if not candidate:
        return None
    path = shutil.which(candidate)
    if not path:
        return None
    try:
        version = subprocess.run([path, "--version"], capture_output=True, text=True, timeout=10)
        if version.returncode == 0:
            return Path(path).resolve(), version.stdout.strip()
    except (OSError, subprocess.TimeoutExpired):
        pass
    return None


async def playwright_binary():
    from playwright.async_api import async_playwright

    async with async_playwright() as pw:
        return pw.chromium.executable_path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--large", action="store_true", help="Include 8K, 16K and 1000-image export")
    parser.add_argument("--suite", action="append", metavar="NAME", help="Run only the named tests/*.py stems")
    parser.add_argument("--screenshots", type=Path, help="Keep screenshots in this directory")
    args = parser.parse_args()
    explicit = os.environ.get("CHROMIUM_PATH") or os.environ.get("CHROMIUM") or os.environ.get("CHROMIUM_BIN")
    if explicit:
        binary = working_binary(explicit)
        if not binary:
            parser.error(f"Cannot launch {explicit!r}. Check --version or clear CHROMIUM_PATH.")
    else:
        bundled = asyncio.run(playwright_binary())
        binary = next((found for c in (bundled, str(FALLBACK), "chromium", "google-chrome")
                       if (found := working_binary(c))), None)
        if not binary:
            parser.error("No working Chromium. Run python3 scripts/install-test-chromium.py, "
                         "install Playwright Chromium, or set CHROMIUM_PATH.")
    suites = {p.stem: p for p in sorted((ROOT / "tests").glob("*.py"))}
    if args.suite and (unknown := set(args.suite) - suites.keys()):
        parser.error("Unknown suite: " + ", ".join(sorted(unknown)))
    print(f"Testing with {binary[1]}", flush=True)
    subprocess.run([sys.executable, str(ROOT / "scripts/build.py")], cwd=ROOT, check=True)
    failed = []
    with tempfile.TemporaryDirectory(prefix="entropy-browser-") as work:
        screenshots = (args.screenshots or Path(work)).resolve()
        screenshots.mkdir(parents=True, exist_ok=True)
        env = dict(os.environ, CHROMIUM=str(binary[0]), CHROMIUM_PATH=str(binary[0]),
                   CHROMIUM_BIN=str(binary[0]), ENTROPY_TEST_SCREENSHOTS=str(screenshots))
        for name in args.suite or suites:
            print(f"\n{name}", flush=True)
            command = [sys.executable, str(suites[name])]
            if name == "export_browser" and args.large:
                command.append("--large")
            if subprocess.run(command, cwd=ROOT, env=env).returncode:
                failed.append(name)
    if failed:
        print("\nFailed suites: " + ", ".join(failed), file=sys.stderr)
        return 1
    print(f"\nPASS {len(args.suite or suites)} browser suites")


if __name__ == "__main__":
    sys.exit(main())
