"""Build the offline GCAT payload supplement from a downloaded psatcat.tsv."""
import csv
import json
import re
import sys
from pathlib import Path

target = Path(__file__).resolve().parents[1] / 'data/missions.json'
missions = {}
with open(sys.argv[1], encoding='utf-8') as source:
    for row in csv.DictReader(source, delimiter='\t', quoting=csv.QUOTE_NONE):
        key = row['#JCAT'].strip()
        if not re.fullmatch(r'S\d+', key):
            continue
        piece = row['Piece'].strip()
        if not re.fullmatch(r'\d{4}-\d{3}[A-Z]+', piece):
            continue
        catalog = int(key[1:])
        if catalog in missions:
            raise ValueError(f'Duplicate GCAT number {catalog}')
        category = row['Category'].strip().rstrip('*')
        launch = ' '.join(row['LDate'].split())
        if not re.fullmatch(r'\d{4} [A-Z][a-z]{2} \d{1,2}', launch):
            launch = ''
        missions[catalog] = [piece, category, launch]

if len(missions) < 25000 or missions.get(25544, [''])[0] != '1998-067A':
    raise ValueError('Incomplete GCAT file')
snapshot = {'credit': 'GCAT, J. McDowell, https://planet4589.org/space/gcat/ (CC BY 4.0). Adapted payload records.',
            'missions': missions}
target.write_text(json.dumps(snapshot, separators=(',', ':')) + '\n', encoding='utf-8')
print(f'{len(missions)} missions')
