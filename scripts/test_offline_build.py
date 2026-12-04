"""Prove that two source-only builds reproduce the shipped HTML offline."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]

# Block Python network access and child processes that could bypass the socket guard.
OFFLINE = """
import runpy, sys
def offline(event, args):
    if event.startswith(('socket.', 'subprocess.', 'os.exec', 'os.spawn', 'os.posix_spawn')) or event == 'os.system':
        raise RuntimeError('Offline build attempted: ' + event)
sys.addaudithook(offline)
sys.argv = sys.argv[1:]
runpy.run_path(sys.argv[0], run_name='__main__')
"""


class OfflineBuildTest(unittest.TestCase):
    def test_source_only_build_matches_release(self):
        release = (ROOT / 'Entropy-Studio.html').read_bytes()
        with tempfile.TemporaryDirectory() as work:
            for index in range(2):
                stage = Path(work) / str(index)
                shutil.copytree(ROOT / 'src', stage / 'src')
                script = stage / 'scripts' / 'build.py'
                script.parent.mkdir()
                shutil.copyfile(ROOT / 'scripts' / 'build.py', script)
                output = stage / 'clean output'
                subprocess.run([sys.executable, '-I', '-S', '-c', OFFLINE,
                                str(script), '--output-dir', str(output)], cwd=work, check=True)
                self.assertEqual(list(output.iterdir()), [output / 'Entropy-Studio.html'])
                self.assertEqual((output / 'Entropy-Studio.html').read_bytes(), release)


if __name__ == '__main__':
    unittest.main()
