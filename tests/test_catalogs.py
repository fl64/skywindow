import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('catalogs', ROOT / 'scripts/update-catalogs.py')
catalogs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(catalogs)


class CatalogTest(unittest.TestCase):
    def test_positions(self):
        self.assertAlmostEqual(catalogs.angle('+07:12:60.0'), 7 + 13 / 60)
        self.assertEqual(catalogs.angle('-00:30:00'), -.5)
        for ra, dec in [(360, 0), (1, -91), (1, float('nan'))]:
            with self.assertRaises(ValueError):
                catalogs.position(ra, dec)

    def test_conditional_download(self):
        old = {'etag': '"old"', 'sha256': 'abc'}
        url = catalogs.SOURCES['galaxies'][0]
        with patch.object(catalogs, 'urlopen', side_effect=HTTPError(url, 304, '', {}, None)) as get:
            self.assertEqual(catalogs.download(url, old), (None, old))
            self.assertEqual(get.call_args.args[0].get_header('If-none-match'), '"old"')

    def test_incomplete_or_failed_update_preserves_previous_snapshot(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'galaxies.json'
            original = (ROOT / 'data/galaxies.json').read_bytes()
            path.write_bytes(original)
            with patch.object(catalogs, 'download', return_value=(b'Name;Type\nNGC1;Other\n', {'sha256': 'new'})):
                with self.assertRaises(ValueError):
                    catalogs.refresh('galaxies', Path(tmp))
            with patch.object(catalogs, 'download', side_effect=TimeoutError):
                with self.assertRaises(TimeoutError):
                    catalogs.refresh('galaxies', Path(tmp))
            self.assertEqual(path.read_bytes(), original)

    def test_publish_once_and_ignore_identical_response(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'galaxies.json'
            rows = json.loads((ROOT / 'data/galaxies.json').read_bytes())['rows']
            with patch.object(catalogs, 'download', return_value=(b'snapshot', {'sha256': 'abc'})), \
                    patch.object(catalogs, 'galaxies', return_value={'rows': rows}) as parse:
                catalogs.refresh('galaxies', Path(tmp))
                catalogs.refresh('galaxies', Path(tmp))
                parse.assert_called_once()
            self.assertEqual(json.loads(path.read_bytes())['rows'], rows)
            self.assertEqual(list(Path(tmp).iterdir()), [path])
