"""Regression cases for archives whose manifest alone looks consistent."""
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
import zipfile

from checkpoint import destination, verify


class CheckpointTests(unittest.TestCase):
    def altered(self, mode, target):
        with zipfile.ZipFile(destination) as src, zipfile.ZipFile(target,'w') as dst:
            manifest = json.loads(src.read('CHECKPOINT.json'))
            for name in src.namelist():
                if name == 'CHECKPOINT.json':
                    continue
                data = src.read(name)
                if name == 'PROGRESS.md':
                    if mode == 'missing':
                        del manifest['sha256'][name]
                        continue
                    if mode == 'changed':
                        data += b' altered'
                        manifest['sha256'][name] = hashlib.sha256(data).hexdigest()
                dst.writestr(name,data)
            if mode == 'commit':
                manifest['commit'] = '0'*40
            dst.writestr('CHECKPOINT.json',json.dumps(manifest))

    def test_inconsistent_git_snapshot(self):
        with tempfile.TemporaryDirectory() as work:
            for mode in ('changed','missing','commit'):
                with self.subTest(mode=mode):
                    path = Path(work)/'damaged.zip'
                    self.altered(mode,path)
                    with self.assertRaises(ValueError):
                        verify(path)


if __name__ == '__main__':
    unittest.main()
