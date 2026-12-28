"""Refresh active CelesTrak satellites, keeping the previous snapshot on failure."""
import argparse
import csv
import gzip
import hashlib
import time
import io
from http.client import HTTPException
import json
import math
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen

BASE = 'https://orbit-data.mikepreston.org/v1/'
TARGET = Path(__file__).resolve().parents[1] / 'data/satellites.json'


def parse_csv(text):
    rows = list(csv.DictReader(io.StringIO(text)))
    if not text.endswith('\n'):
        raise ValueError('Incomplete CSV response')
    for row in rows:
        if None in row or None in row.values():
            raise ValueError('Incomplete CSV row')
        for field in ('NORAD_CAT_ID', 'EPHEMERIS_TYPE', 'ELEMENT_SET_NO', 'REV_AT_EPOCH'):
            row[field] = int(row[field])
        for field in ('MEAN_MOTION', 'ECCENTRICITY', 'INCLINATION', 'RA_OF_ASC_NODE',
                      'ARG_OF_PERICENTER', 'MEAN_ANOMALY', 'BSTAR', 'MEAN_MOTION_DOT', 'MEAN_MOTION_DDOT'):
            row[field] = float(row[field])
    return rows


def validate(rows):
    if not isinstance(rows, list) or not any(r['NORAD_CAT_ID'] == 25544 for r in rows):
        raise ValueError('Missing ISS orbit')
    if len({r['NORAD_CAT_ID'] for r in rows}) != len(rows):
        raise ValueError('Duplicate satellite identifier')
    now = datetime.now(timezone.utc)
    fresh = 0
    for row in rows:
        epoch = datetime.fromisoformat(row['EPOCH'].rstrip('Z')).replace(tzinfo=timezone.utc)
        if abs((now - epoch).total_seconds()) < 72 * 3600:
            fresh += 1
        for field in ('MEAN_MOTION', 'ECCENTRICITY', 'INCLINATION', 'RA_OF_ASC_NODE',
                      'ARG_OF_PERICENTER', 'MEAN_ANOMALY', 'BSTAR', 'NORAD_CAT_ID',
                      'MEAN_MOTION_DOT', 'MEAN_MOTION_DDOT'):
            if not math.isfinite(row[field]):
                raise ValueError(field)
        if not row['OBJECT_NAME'] or row['MEAN_MOTION'] <= 0 or not 0 <= row['ECCENTRICITY'] < 1:
            raise ValueError('Invalid orbit')

    if fresh < len(rows) / 2:
        raise ValueError('Most orbital records are stale')


def download(path):
    request = Request(BASE + path, headers={'Accept-Encoding': 'gzip'})
    with urlopen(request, timeout=120) as response:
        if response.status != 200:
            raise ValueError(f'HTTP {response.status}')
        raw = response.read()
        return gzip.decompress(raw) if response.headers.get('Content-Encoding') == 'gzip' else raw


def refresh(source=None, previous=None):
    if source:
        text = source.read_text(encoding='utf-8-sig')
        rows = json.loads(text) if text.lstrip().startswith('[') else parse_csv(text)
        digest = None
    else:
        status = json.loads(download('status/gp/active.json'))
        digest = status['sha256']
        if status['dataset'] != 'active' or not digest:
            raise ValueError('Invalid active catalog metadata')
        if digest == previous and TARGET.exists():
            return digest
        raw = download('gp/active.json')
        if hashlib.sha256(raw).hexdigest() != digest:
            raise ValueError('Catalog digest mismatch')
        rows = json.loads(raw)
        if len(rows) != status['record_count']:
            raise ValueError('Catalog size mismatch')
    validate(rows)
    if len(rows) < 10000:
        raise ValueError('Expected the complete active catalog, not a subgroup')
    with tempfile.NamedTemporaryFile(dir=TARGET.parent, delete=False, mode='w') as stream:
        tmp = Path(stream.name)
        try:
            json.dump(rows, stream, allow_nan=False, separators=(',', ':'))
            stream.flush()
            os.chmod(tmp, 0o644)
            os.replace(tmp, TARGET)
        finally:
            tmp.unlink(missing_ok=True)
    print(f'{len(rows)} orbits: {TARGET}', flush=True)
    return digest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--file', type=Path, help='Use a complete local active CSV or OMM JSON file')
    mode.add_argument('--watch', action='store_true', help='Check Orbit Data every six hours')
    args = parser.parse_args()
    if not args.watch:
        refresh(args.file)
        return
    digest = None
    while True:
        try:
            digest = refresh(previous=digest)
        except (OSError, HTTPException, EOFError, ValueError, TypeError, KeyError) as error:
            print(f'Update failed: {error}. Keeping the previous catalog.', flush=True)
        time.sleep(6 * 3600)


if __name__ == '__main__':
    main()
