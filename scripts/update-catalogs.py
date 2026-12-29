"""Refresh local sky catalogs without exposing a partial snapshot to the viewer."""
import argparse
import csv
from datetime import datetime, timezone
import hashlib
import html
from http.client import HTTPException
import io
import json
import math
import os
from pathlib import Path
import re
import tempfile
import time
from urllib.error import HTTPError
from urllib.request import Request, urlopen

RAW = 'https://raw.githubusercontent.com/'
SOURCES = {
    'galaxies': [RAW + 'mattiaverga/OpenNGC/master/database_files/NGC.csv'],
    'black-holes': ['https://www.astro.puc.cl/BlackCAT/transients.php',
                    RAW + 'achael/eht-imaging/main/ehtim/const_def.py'],
    'star-catalog': [RAW + 'ofrohn/d3-celestial/master/data/stars.6.json',
                     RAW + 'astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv'],
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def position(ra, dec):
    require(0 <= ra < 360 and -90 <= dec <= 90, 'Invalid equatorial coordinates')
    return [ra, dec]


def angle(value):
    degrees, minutes, seconds = map(float, value.split(':'))
    # OpenNGC rounds IC3322A to +07:12:60.0, equivalent to +07:13:00.0.
    require(0 <= minutes < 60 and 0 <= seconds <= 60, 'Invalid sexagesimal angle')
    return math.copysign(abs(degrees) + minutes / 60 + seconds / 3600, degrees)


def table(raw, delimiter=','):
    reader = csv.DictReader(io.StringIO(raw.decode('utf-8-sig')), delimiter=delimiter, strict=True)
    for row in reader:
        require(None not in row and None not in row.values(), 'Incomplete CSV record')
        yield row


def galaxies(raw):
    kinds = {'G': 'Galaxy', 'GPair': 'Galaxy pair', 'GTrpl': 'Galaxy triplet', 'GGroup': 'Galaxy group'}
    rows = []
    last = None
    for row in table(raw, ';'):
        last = row['Name']
        if row['Type'] not in kinds:
            continue
        label = re.sub(r'^(NGC|IC)0*', r'\1 ', row['Name'])
        names = [label, row['Common names']]
        if row['M']:
            names.insert(0, f"M{int(row['M'])}")
        item = {'name': ' · '.join(filter(None, names)), 'info': kinds[row['Type']], 'source': 'OpenNGC',
                'eq': position(angle(row['RA']) * 15, angle(row['Dec']))}
        for band in ('V', 'B'):
            if row[band + '-Mag']:
                item.update(mag=float(row[band + '-Mag']), band=band)
                break
        for field, key in [('MajAx', 'major'), ('Redshift', 'redshift')]:
            if row[field]:
                item[key] = float(row[field])
        rows.append(item)
    require(last == 'NGC7840' and len(rows) >= 10750, 'Incomplete OpenNGC table')
    return {'rows': rows}


def black_holes(raw, eht):
    text = raw.decode()
    count = re.search(r'<h3>(\d+) Black holes', text)
    rows = []
    for weight, tr in re.findall(r'<tr style=font-weight:(bold|normal)>(.*?)</tr>', text, re.S):
        cells = [html.unescape(re.sub('<.*?>', '', td).strip()) for td in re.findall('<td .*?>(.*?)</td>', tr, re.S)]
        require(len(cells) == 11, 'Incomplete BlackCAT row')
        candidate = weight == 'normal'
        item = {'name': ' '.join(cells[1].split()), 'source': 'BlackCAT', 'blackcat': int(cells[0]),
                'info': 'Black hole candidate' if candidate else 'Stellar-mass black hole', 'candidate': candidate,
                'eq': position(angle(cells[2]) * 15, angle(cells[3]))}
        if cells[8]:
            item['distanceText'] = cells[8] + ' kpc'
        rows.append(item)
    require(count and int(count[1]) == len(rows) >= 75, 'Incomplete BlackCAT table')
    require(len({r['blackcat'] for r in rows}) == len(rows), 'Duplicate BlackCAT ID')
    # Read published numeric positions only. Never execute remote source code.
    coordinates = dict(re.findall(r'^(RA_\w+|DEC_\w+) = ([0-9.-]+) ', eht.decode(), re.M))
    for key, name in [('SGRA', 'Sagittarius A* · Sgr A*'), ('M87', 'M87*')]:
        rows.append({'name': name, 'source': 'eht-imaging', 'info': 'Supermassive black hole',
                     'eq': position(float(coordinates['RA_' + key]) * 15, float(coordinates['DEC_' + key]))})
    return {'rows': rows}


def stars(base, supplement):
    rows, properties, extra = [], {}, []
    for entry in json.loads(base)['features']:
        ra, dec = entry['geometry']['coordinates']
        require(-180 <= ra <= 180, 'Invalid stellar longitude')
        position(ra % 360, dec)
        fields = entry['properties']
        require(isinstance(entry['id'], int) and entry['id'] > 0 and math.isfinite(fields['mag']), 'Invalid bright star')
        rows.append([ra, dec, fields['mag'], fields['bv'], entry['id']])
    original = {r[4] for r in rows}
    require(len(original) == len(rows) >= 5044, 'Incomplete or duplicate bright stars')
    last = 0
    for star in table(supplement):
        last = int(star['id'])
        if not star['hip']:
            continue
        hip = int(star['hip'])
        dist = float(star['dist'])
        ly = round(dist * 3.26156, 1) if 0 < dist < 100000 else None
        details = [star['proper'] or star['bf'].strip(), ly, star['spect']]
        if hip in original:
            properties[hip] = details
            continue
        eq = position(float(star['ra']) * 15, float(star['dec']))
        mag = float(star['mag'])
        require(mag > 6 and star['con'], 'Unexpected HYG entry')
        extra.append([*eq, mag, float(star['ci']) if star['ci'] else None, hip, *details, star['con']])
    require(last >= 119630 and len(extra) >= 112910 and len(properties) >= 5041, 'Incomplete HYG')
    require(len({r[4] for r in extra}) == len(extra), 'Duplicate HIP')
    return {'rows': rows, 'properties': properties, 'extra': extra}


def download(url, old):
    headers = {}
    if old.get('etag'):
        headers['If-None-Match'] = old['etag']
    elif old.get('modified'):
        headers['If-Modified-Since'] = old['modified']
    try:
        response = urlopen(Request(url, headers=headers), timeout=90)
    except HTTPError as error:
        if error.code == 304 and headers:
            return None, old
        raise
    with response:
        require(response.status == 200, 'Unexpected HTTP response')
        raw = response.read(64000001)
        require(0 < len(raw) <= 64000000, 'Invalid catalog size')
        require(len(raw) == int(response.headers.get('Content-Length', len(raw))), 'Truncated response')
        meta = {'sha256': hashlib.sha256(raw).hexdigest(), 'etag': response.headers.get('ETag'),
                'modified': response.headers.get('Last-Modified')}
        return raw, meta


def refresh(name, directory):
    target = directory / (name + '.json')
    previous = json.loads(target.read_bytes()) if target.exists() else {}
    sources, inputs = {}, []
    for url in SOURCES[name]:
        raw, meta = download(url, previous.get('sources', {}).get(url, {}))
        sources[url] = meta
        inputs.append(raw)
    if all(meta['sha256'] == previous.get('sources', {}).get(url, {}).get('sha256') for url, meta in sources.items()):
        print(f'{name}: unchanged', flush=True)
        return
    # Rebuild a changed multi-source snapshot from a consistent set of complete inputs.
    for i, url in enumerate(SOURCES[name]):
        if inputs[i] is None:
            inputs[i], sources[url] = download(url, {})
    parse = {'galaxies': galaxies, 'black-holes': black_holes, 'star-catalog': stars}[name]
    result = parse(*inputs)
    rows = result['rows']
    if name != 'star-catalog':
        require(all(r['name'] for r in rows) and len({r['name'] for r in rows}) == len(rows), 'Invalid catalog names')
    require(len(rows) >= len(previous.get('rows', [])), 'Catalog shrank')
    require(len(result.get('extra', [])) >= len(previous.get('extra', [])), 'HYG supplement shrank')
    result.update(sources=sources, updated=datetime.now(timezone.utc).date().isoformat())
    with tempfile.NamedTemporaryFile(dir=directory, delete=False, mode='w', encoding='utf-8') as stream:
        tmp = Path(stream.name)
        try:
            json.dump(result, stream, allow_nan=False, ensure_ascii=False, separators=(',', ':'))
            stream.flush()
            os.chmod(tmp, 0o644)
            os.replace(tmp, target)
        finally:
            tmp.unlink(missing_ok=True)
    print(f"{name}: {len(rows) + len(result.get('extra', []))} records", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--watch', action='store_true', help='Check at startup and once a day')
    parser.add_argument('--catalog', choices=SOURCES)
    parser.add_argument('--output', type=Path, default=Path('/app/data'))
    args = parser.parse_args()
    while True:
        failed = False
        for name in [args.catalog] if args.catalog else SOURCES:
            try:
                refresh(name, args.output)
            except (OSError, HTTPException, csv.Error, ValueError, TypeError, KeyError, IndexError) as error:
                failed = True
                print(f'{name}: {error}. Keeping the previous snapshot.', flush=True)
        if not args.watch:
            return int(failed)
        time.sleep(86400)


if __name__ == '__main__':
    raise SystemExit(main())
