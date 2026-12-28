"""Refresh CelesTrak stations, keeping the previous snapshot on failure."""
import json
import math
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import urlopen

URL = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=json'
TARGET = Path(__file__).resolve().parents[1] / 'data/satellites.json'


def validate(rows):
    if not isinstance(rows, list) or not any(r['NORAD_CAT_ID'] == 25544 for r in rows):
        raise ValueError('Missing ISS orbit')
    for row in rows:
        epoch = datetime.fromisoformat(row['EPOCH'].rstrip('Z')).replace(tzinfo=timezone.utc)
        if abs((datetime.now(timezone.utc) - epoch).total_seconds()) > 7 * 86400:
            raise ValueError('Orbit older than seven days or invalid epoch')
        for field in ('MEAN_MOTION', 'ECCENTRICITY', 'INCLINATION', 'RA_OF_ASC_NODE',
                      'ARG_OF_PERICENTER', 'MEAN_ANOMALY', 'BSTAR', 'NORAD_CAT_ID'):
            if not math.isfinite(row[field]):
                raise ValueError(field)
        if not row['OBJECT_NAME'] or row['MEAN_MOTION'] <= 0 or not 0 <= row['ECCENTRICITY'] < 1:
            raise ValueError('Invalid orbit')


def main():
    with urlopen(URL, timeout=25) as response:
        rows = json.load(response)
    validate(rows)
    with tempfile.NamedTemporaryFile(dir=TARGET.parent, delete=False, mode='w') as stream:
        tmp = Path(stream.name)
        try:
            json.dump(rows, stream, allow_nan=False)
            stream.flush()
            os.chmod(tmp, 0o644)
            os.replace(tmp, TARGET)
        finally:
            tmp.unlink(missing_ok=True)
    print(f'{len(rows)} orbits: {TARGET}')


if __name__ == '__main__':
    main()
