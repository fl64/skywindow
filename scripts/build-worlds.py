"""Run with the PHL hwc.csv and hwc_table_all.csv files from https://phl.upr.edu/hwc/data."""
import csv
import hashlib
import json
import sys
from pathlib import Path

source = Path(sys.argv[1])
digest = hashlib.sha256(source.read_bytes()).hexdigest()
if digest != 'cc8a68b0181e87ab00ddae9d7cedb6ead10a43cbaa43fb5fdb349af8aaf20e3a':
    raise ValueError('Review the catalog version, columns and credits before updating.')
with open(sys.argv[2], encoding='utf-8', newline='') as table:
    expected = {p['Name'] for p in csv.DictReader(table)}
hosts = {}
with source.open(encoding='utf-8', newline='') as table:
    for row in csv.DictReader(table):
        if row['P_HABITABLE'] not in ('1', '2'):
            continue
        name = row['P_NAME']
        expected.remove(name)
        key = row['S_NAME']
        host = hosts.setdefault(key, dict(name=key, ra=float(row['S_RA']), dec=float(row['S_DEC']),
                                          pc=float(row['S_DISTANCE']), planets=[]))
        host['planets'].append(dict(name=name, sample=int(row['P_HABITABLE']),
                                    days=float(row['P_PERIOD']), radius=float(row['P_RADIUS']),
                                    estimated=row['P_DETECTION'] == 'Radial Velocity'))
if expected or len(hosts) != 58:
    raise ValueError('Incomplete host list')
for host in hosts.values():
    host['planets'].sort(key=lambda planet: planet['name'])
snapshot = dict(credit='PHL @ UPR Arecibo. Habitable Worlds Catalog. Selected fields grouped by host.',
                release='2024-03-21', source='https://phl.upr.edu/hwc/data',
                license='https://creativecommons.org/licenses/by-nc-sa/3.0/',
                hosts=sorted(hosts.values(), key=lambda host: host['pc']))
target = Path(__file__).resolve().parents[1] / 'data/worlds.json'
target.write_text(json.dumps(snapshot, indent=2) + '\n', encoding='utf-8')
print(f"{sum(len(h['planets']) for h in hosts.values())} planets in {len(hosts)} systems")
