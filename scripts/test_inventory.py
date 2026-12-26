"""Check the component inventory against the shipped file and source tree."""
from pathlib import Path
import hashlib
import json
import re
import unittest

root=Path(__file__).resolve().parents[1]
class InventoryTest(unittest.TestCase):
    def test_components(self):
        html=(root/'Entropy-Studio.html').read_text()
        match=re.search(r'<script type="application/json" id="studio-components">([^<]+)</script>',html)
        self.assertIsNotNone(match)
        data=json.loads(match[1])
        self.assertEqual(data['version'],1)
        files=data['components']
        sources={str(p.relative_to(root)) for p in (root/'src').iterdir() if p.suffix in {'.js','.html','.css'}}
        self.assertEqual(len(files),len(sources))
        self.assertEqual({row['source'] for row in files},sources)
        for row in files:
            path=root/row['source']
            self.assertEqual(row['sha256'],hashlib.sha256(path.read_bytes()).hexdigest())
            self.assertEqual(row['origin'],'ENTROPY STUDIO')
            self.assertEqual(row['license'],'NOASSERTION')
            if path.suffix!='.html':
                self.assertIn(path.read_text(),html)
        self.assertEqual(len(re.findall(r'<script\b',html)),1+len(list((root/'src').glob('*.js'))))
        self.assertNotRegex(html,r'<script[^>]+\bsrc=')
        print(len(files),'runtime sources verified')
if __name__=='__main__':
    unittest.main()
