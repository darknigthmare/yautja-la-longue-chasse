"""Exercise real Git origins while corrupting only disposable mounted candidates."""
import hashlib
import json
import pathlib
import tempfile
import unittest

from verify_runtime_config import CURRENT_PATH, INVENTORY_PATH, PREVIOUS_PATH, verify_runtime_config

PROJECT = pathlib.Path(__file__).resolve().parents[3]


class RuntimeConfigurationPins(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory(prefix='yautja-predator-runtime-')
        self.addCleanup(directory.cleanup)
        self.root = pathlib.Path(directory.name)
        for name in (CURRENT_PATH, PREVIOUS_PATH, '.vercelignore', 'tsconfig.json'):
            target = self.root / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes((PROJECT / name).read_bytes())

    def verify(self):
        return verify_runtime_config(self.root, git_root=PROJECT)

    def test_exact_current_files_accept_an_independently_evolving_current_inventory(self):
        current_inventory = self.root / INVENTORY_PATH
        current_inventory.parent.mkdir(parents=True)
        current_inventory.write_text('{"currentCandidate": true}\n')
        report = self.verify()
        self.assertEqual(report['currentConfigPinsVerified'], 2)
        self.assertEqual(report['historicalInventoryGitBlob'], '398edafcc7e9e059fd9d60ec981e7c33a619a3d8')
        self.assertEqual(report['currentConfigGitBlob'], '503e6b9c384d2d4ba1e668eb836b2419eb7dc8b2')

    def test_same_size_corruption_is_rejected(self):
        target = self.root / '.vercelignore'
        raw = target.read_bytes()
        target.write_bytes(bytes([raw[0] ^ 1]) + raw[1:])
        with self.assertRaisesRegex(AssertionError, r'SHA256 mismatch: \.vercelignore'):
            self.verify()

    def test_truncated_config_is_rejected(self):
        target = self.root / '.vercelignore'
        target.write_bytes(target.read_bytes()[:-1])
        with self.assertRaisesRegex(AssertionError, r'size mismatch: \.vercelignore'):
            self.verify()

    def test_rewritten_historical_admission_is_rejected(self):
        target = self.root / PREVIOUS_PATH
        raw = target.read_bytes()
        target.write_bytes(raw.replace(b'2026-12-04', b'2026-12-05', 1))
        with self.assertRaisesRegex(AssertionError, 'SHA256 mismatch: ' + PREVIOUS_PATH):
            self.verify()

    def test_matching_mutated_file_and_pin_cannot_replace_the_published_source(self):
        target = self.root / '.vercelignore'
        raw = target.read_bytes() + b'altered\n'
        target.write_bytes(raw)
        admission_path = self.root / CURRENT_PATH
        admission = json.loads(admission_path.read_bytes())
        admission['currentPin'].update(bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest(),
            gitBlobSha1=hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest())
        admission_path.write_text(json.dumps(admission))
        with self.assertRaisesRegex(AssertionError, 'exact published source blob'):
            self.verify()

    def test_tsconfig_retains_its_original_exact_pin(self):
        target = self.root / 'tsconfig.json'
        raw = target.read_bytes()
        target.write_bytes(bytes([raw[0] ^ 1]) + raw[1:])
        with self.assertRaisesRegex(AssertionError, r'SHA256 mismatch: tsconfig\.json'):
            self.verify()


if __name__ == '__main__':
    unittest.main()
