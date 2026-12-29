"""Build the local place index from GeoNames cities15000 (CC BY 4.0)."""
import io
import json
from pathlib import Path
import re
from urllib.request import urlopen
from zipfile import ZipFile

source = "https://download.geonames.org/export/dump/cities15000.zip"
target = Path(__file__).resolve().parents[1] / "data" / "cities.json"
with urlopen(source, timeout=30) as response:
    archive = ZipFile(io.BytesIO(response.read()))
rows = []
for line in archive.read("cities15000.txt").decode().splitlines():
    fields = line.split("\t")
    name, ascii_name, aliases = fields[1:4]
    lat, lon = map(float, fields[4:6])
    if not name or not (-85 <= lat <= 85 and -180 <= lon <= 180):
        continue
    names = [name, ascii_name]
    if ascii_name.endswith(" City"):
        names.append(ascii_name[:-5])
    names.extend(a for a in aliases.split(",") if re.search("[А-Яа-яЁё]", a))
    rows.append((int(fields[14]), [list(dict.fromkeys(names)), fields[8], round(lat, 4), round(lon, 4)]))

if len(rows) < 25000:
    raise ValueError("Incomplete city list")
rows.sort(key=lambda row: -row[0])
text = json.dumps([city for _, city in rows], ensure_ascii=False, separators=(",", ":"))
target.write_text(text + "\n", encoding="utf-8")
print(f"{len(rows)} cities")
