# Skywindow

We still live under the stars. City lights make it easy to forget.

Skywindow shows you the stars that the city lights hide, just above the rooftops you know.

## Start

Run these commands from the project directory:

```sh
docker build -t skywindow:local .
docker run -d --name skywindow -p 127.0.0.1:8787:80 -v "$PWD/data:/usr/share/nginx/html/data:ro" skywindow:local
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8787/
```

1. Open http://127.0.0.1:8787/.
2. Select your location on the map.
3. Select a landmark in the direction you face.
4. Open the sky view. Drag to change direction. Use the wheel to change the field of view.

Use `docker stop skywindow` to stop the container. Use `docker start skywindow` to start it again.

<details>
<summary>View, privacy, data sources and checks</summary>

## View

The interface uses English. Settings group the controls by observer, field of view, sky, satellites, city, time and visual effects.
The window view limits the upper edge to 35° by default. A narrow screen can reduce the horizontal field of view.
Home restores the original direction, tilt and zoom. It does not change the time or the layers.

Select a heading in Settings to expand its section. Select another heading to collapse the first section.
Use the information button to hide labels and hover cards. Each layer has its own information switch. These switches retain your field selections.

- Ambient hides technical overlays. Move the pointer or tap the screen to show the controls.
- Explore shows a short description when you point to an object. Select the object to open a card.
- Science adds labels. Select the fields in Sky, Satellites or City.

Press `/` or select Search. Enter a name or a Hipparcos identifier. Center turns the camera once. Track follows the object. Drag, zoom or select Home to stop tracking.
For a hidden star or planet, the app checks the line of sight every five minutes for 24 hours. The estimate can miss short gaps. It does not predict naked-eye visibility.
A sky survey shows a field around a star, not its surface. External links open only on request. The survey link sends celestial coordinates, not your location.

Select the clock to open Time. Play tonight runs from sunset to sunrise at 600 times normal speed. It uses the current night if one is in progress. Solar events use a flat horizon. The button is unavailable if the app cannot calculate a complete night.
LIVE uses the current time. You can pause the simulation or change its speed. The slider adds up to 12 hours in either direction.
Outside night playback, the simulation returns to LIVE if the difference exceeds one day. The clock uses the time zone of your device.

The full catalog option removes the magnitude filter. The local catalog contains 5,044 stars through magnitude 6.
The sky model ignores clouds, light pollution and atmospheric refraction. Celestial keeps stars visible by day. Natural hides them in daylight. Deep Night removes sunlight.
The app enlarges the Sun and Moon. Twinkling simulates changes in brightness near the horizon.

## City and privacy

The browser stores your location and settings in local storage. Other people with the same browser profile can see them.
The map requests tiles from OpenStreetMap. Only the button to load buildings sends a location to [Overpass](https://overpass-api.de/).
The browser rounds the coordinates to three decimal places for this request. It uses your exact position locally.

The query covers 800 m. The model includes buildings within 700 m of the observer.
The browser stores the data in IndexedDB. It can reuse the data offline. The load button uses the cache for seven days.
For older records without addresses, use the button to update buildings and addresses.

- Set your floor or enter your eye height in meters. The model adds 3 m per floor above the first floor to 1.5 m.
- Select a building to inspect it on the map or correct its height locally. The app does not edit OpenStreetMap.
- The model uses `height`, then `building:levels` times 3 m. If neither value exists, it uses 6 m.
- Labels use addresses or names from building outlines. Distant labels have less contrast. The app does not infer street names.
- The model uses flat ground, flat roofs and closed building outlines. It excludes complex relations, trees and terrain.
- Your own building does not block the sky. You can show its outline and a small plan on screens taller than 360 pixels.
- The ground texture and contact shadows are visual aids. Optional window lights are decorative. They do not indicate occupancy.
- Decorative hills appear only when no other building appears in the view.

## Satellites

Run `python3 scripts/update-satellites.py` on the host with Python 3.11 or later. You can schedule it every six hours.
The script checks [CelesTrak station data](https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=json) before it replaces `data/satellites.json`.
The browser reads this file at startup and once per hour. The mounted directory lets the container use updates without a new build.

The browser calculates satellite positions from orbital elements, not live telemetry. It hides orbits at least 72 hours from their epoch.
The optional path shows the next two minutes. Brightness depends on distance and the shadow of Earth. A marker does not guarantee visibility.

## Hosting and sources

Use an HTTPS proxy for public access. For static hosting, serve only `index.html`, `js/`, `css/`, `vendor/` and `data/`.
Check the [tile policy](https://operations.osmfoundation.org/policies/tiles/) and the terms of each data source before public use.

- Map and buildings: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
- `data/stellar.json`: [HYG 4.1, David Nash](https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). This subset retains the same license. It maps Hipparcos IDs to a name or designation, distance in light-years and spectral class. It excludes unknown distances.
- `data/milky-way.png`: five [d3-celestial Milky Way contours](https://github.com/ofrohn/d3-celestial/blob/master/data/milkyway.json). [Olaf Frohn credits Jose R. Vieira](https://github.com/ofrohn/d3-celestial/blob/master/readme.md) for the Milky Way Outline Catalog. The library uses the BSD license. Check the separate terms for the original contours before redistribution. The local texture combines the levels with soft edges in J2000 coordinates. It is not a photograph.
- Stars and constellation lines: [d3-celestial](https://github.com/ofrohn/d3-celestial), Olaf Frohn, BSD. See `vendor/celestial-LICENSE.txt`.
  The star data comes from XHIP, Anderson and Francis (2012), V/137D. It includes J2000 coordinates, magnitude, B−V and HIP identifiers.
- [Astronomy Engine 2.1.19](https://github.com/cosinekitty/astronomy) and [satellite.js 6.0.1](https://github.com/shashwatak/satellite-js): MIT. [Leaflet 1.9.4](https://leafletjs.com/): BSD. See `vendor/` for licenses.

## Checks

```sh
for f in js/*.js; do node --check "$f" || exit 1; done
node --test tests/*.test.mjs
OPENSPEC_TELEMETRY=0 openspec validate --all --strict
```

1. Select a landmark due north. Check that the heading is 0°.
2. Disable satellites. Reload the page. Check the heading and the satellite switch.
3. Block the orbit request. Check that stars remain visible and the satellite settings show an error.
4. On floor 5, check that the model uses 13.5 m for eye height.
5. Set a nearby building to 12 m, then to 18 m. Its roof must move from below the horizon to above it.
6. Reload immediately. Check the height. Reset the correction.
7. Rotate the view across north. Check that buildings do not disappear at the boundary. Restore the original view.

</details>
