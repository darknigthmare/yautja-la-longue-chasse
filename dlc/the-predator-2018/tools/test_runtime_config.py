"""Exercise real Git origins while corrupting only disposable mounted candidates."""
import hashlib
import json
import pathlib
import subprocess
import tempfile
import unittest

from verify_runtime_config import (CURRENT_PATH, INVENTORY_PATH, PREVIOUS_PATH,
                                   TYPESCRIPT_PATH, TYPESCRIPT_SOURCE_COMMIT,
                                   CURRENT_TYPESCRIPT_PATH, CURRENT_TYPESCRIPT_SOURCE_COMMIT,
                                   ARCHIVED_V284_FIXTURE_EXCLUSION, verify_runtime_config)

PROJECT = pathlib.Path(__file__).resolve().parents[3]


class RuntimeConfigurationPins(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory(prefix='yautja-predator-runtime-')
        self.addCleanup(directory.cleanup)
        self.root = pathlib.Path(directory.name)
        for name in (CURRENT_PATH, PREVIOUS_PATH, TYPESCRIPT_PATH, CURRENT_TYPESCRIPT_PATH,
                     '.vercelignore', 'tsconfig.json'):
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
        self.assertEqual(report['typescript']['sourceCommit'], TYPESCRIPT_SOURCE_COMMIT)
        self.assertEqual(report['typescript']['gitBlobSha1'], '68d47ab7e92e05354c6c37a6ae71ece5ae33a879')
        self.assertTrue(report['typescript']['historicalPinPreserved'])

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

    def test_tsconfig_retains_its_reviewed_exact_pin(self):
        target = self.root / 'tsconfig.json'
        raw = target.read_bytes()
        target.write_bytes(bytes([raw[0] ^ 1]) + raw[1:])
        with self.assertRaisesRegex(AssertionError, r'SHA256 mismatch: tsconfig\.json'):
            self.verify()

    def test_rewritten_historical_typescript_pin_is_rejected(self):
        path = self.root / TYPESCRIPT_PATH
        admission = json.loads(path.read_bytes())
        admission['historicalPin']['bytes'] += 1
        path.write_text(json.dumps(admission))
        with self.assertRaisesRegex(AssertionError, 'Historical TypeScript pin changed'):
            self.verify()

    def test_matching_mutated_typescript_and_pin_cannot_replace_the_published_source(self):
        path = self.root / 'tsconfig.json'
        raw = path.read_bytes() + b'\n'
        path.write_bytes(raw)
        pin_path = self.root / TYPESCRIPT_PATH
        admission = json.loads(pin_path.read_bytes())
        admission['currentPin'].update(bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest(),
            gitBlobSha1=hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest())
        pin_path.write_text(json.dumps(admission))
        with self.assertRaisesRegex(AssertionError, 'TypeScript admission must bind the exact published source blob'):
            self.verify()

    def test_unreviewed_typescript_source_is_rejected(self):
        path = self.root / TYPESCRIPT_PATH
        admission = json.loads(path.read_bytes())
        admission['sourceCommit'] = '0' * 40
        path.write_text(json.dumps(admission))
        with self.assertRaisesRegex(AssertionError, 'Unexpected TypeScript config source'):
            self.verify()

    def test_v2_binds_exact_current_bytes_and_preserves_the_v1_chain(self):
        report = self.verify()
        self.assertEqual(report['typescript']['role'], 'preserved-v1-admission')
        current = report['currentTypescript']
        self.assertEqual(current['role'], 'current-v2-admission')
        self.assertEqual(current['sourceCommit'], CURRENT_TYPESCRIPT_SOURCE_COMMIT)
        self.assertEqual(current['gitBlobSha1'], '24b6abb5496be96f11cfcbada7a7fa1a2950c0b3')
        self.assertEqual(current['sha256'], '0c16101da3a93cfd0d9b442dcc5b01eb7598050bdcfc08b3c3480ca100912849')
        self.assertEqual(current['bytes'], 1117)
        self.assertEqual(current['previousAdmissionGitBlob'], 'dbaaa276a8cea35b5d52fbbb2e60ba866f2f749c')
        self.assertEqual(current['previousConfigGitBlob'], report['typescript']['gitBlobSha1'])
        self.assertEqual(current['archiveOnlyExclusion'], ARCHIVED_V284_FIXTURE_EXCLUSION)
        self.assertTrue(current['historicalPinPreserved'])

    def test_v2_rejects_rewritten_v1_metadata_even_when_its_config_pin_is_unchanged(self):
        path = self.root / TYPESCRIPT_PATH
        path.write_bytes(path.read_bytes().replace(b'2026-12-09', b'2026-12-10', 1))
        with self.assertRaisesRegex(AssertionError, 'SHA256 mismatch: ' + TYPESCRIPT_PATH):
            self.verify()

    def test_v2_cannot_repin_a_rewritten_v1_admission(self):
        path = self.root / TYPESCRIPT_PATH
        raw = path.read_bytes().replace(b'2026-12-09', b'2026-12-10', 1)
        path.write_bytes(raw)
        admission_path = self.root / CURRENT_TYPESCRIPT_PATH
        admission = json.loads(admission_path.read_bytes())
        admission['previousTypescriptAdmission'].update(bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest(),
            gitBlobSha1=hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest())
        admission_path.write_text(json.dumps(admission))
        with self.assertRaisesRegex(AssertionError, 'v1 TypeScript admission must remain the immutable published source object'):
            self.verify()

    def test_v2_rejects_an_unreviewed_source_commit(self):
        path = self.root / CURRENT_TYPESCRIPT_PATH
        admission = json.loads(path.read_bytes())
        admission['sourceCommit'] = '0' * 40
        path.write_text(json.dumps(admission))
        with self.assertRaisesRegex(AssertionError, 'Unexpected current TypeScript config source'):
            self.verify()

    def test_v2_rejects_a_broader_declared_exclusion(self):
        path = self.root / CURRENT_TYPESCRIPT_PATH
        admission = json.loads(path.read_bytes())
        admission['archiveOnlyExclusion'] = 'production/**'
        path.write_text(json.dumps(admission))
        with self.assertRaisesRegex(AssertionError, 'Unexpected current TypeScript archive exclusion'):
            self.verify()

    def test_v2_rejects_a_truncated_mounted_config(self):
        path = self.root / 'tsconfig.json'
        path.write_bytes(path.read_bytes()[:-1])
        with self.assertRaisesRegex(AssertionError, r'size mismatch: tsconfig\.json'):
            self.verify()

    def test_v2_rejects_the_previous_config_as_a_current_fallback(self):
        self.verify()
        path = self.root / 'tsconfig.json'
        path.write_bytes(subprocess.check_output(
            ['git', 'show', TYPESCRIPT_SOURCE_COMMIT + ':tsconfig.json'], cwd=PROJECT))
        with self.assertRaisesRegex(AssertionError, r'size mismatch: tsconfig\.json'):
            self.verify()

    def test_v2_rejects_matching_mutated_configs_and_pins(self):
        path = self.root / 'tsconfig.json'
        original = path.read_bytes()
        admission_path = self.root / CURRENT_TYPESCRIPT_PATH
        original_admission = admission_path.read_bytes()
        for mutation in ('extra-exclusion', 'compiler-option', 'include-pattern', 'whitespace'):
            with self.subTest(mutation=mutation):
                config = json.loads(original)
                if mutation == 'extra-exclusion':
                    config['exclude'].append('app/game/**')
                elif mutation == 'compiler-option':
                    config['compilerOptions']['strict'] = False
                elif mutation == 'include-pattern':
                    config['include'] = ['app/page.tsx']
                raw = original + b'\n' if mutation == 'whitespace' else json.dumps(config).encode()
                path.write_bytes(raw)
                admission = json.loads(original_admission)
                admission['currentPin'].update(bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest(),
                    gitBlobSha1=hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest())
                admission_path.write_text(json.dumps(admission))
                with self.assertRaisesRegex(AssertionError, 'current TypeScript admission must bind the exact published source blob'):
                    self.verify()

    def test_v2_rejects_symlinked_current_config(self):
        path = self.root / 'tsconfig.json'
        original = path.read_bytes()
        candidate = self.root / 'same-bytes-tsconfig.json'
        candidate.write_bytes(original)
        path.unlink()
        path.symlink_to(candidate)
        with self.assertRaisesRegex(AssertionError, 'regular file without symlink traversal: tsconfig.json'):
            self.verify()


if __name__ == '__main__':
    unittest.main()
