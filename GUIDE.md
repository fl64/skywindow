# Skywindow guide

## Start

Run these commands from the project directory:

```sh
docker compose up -d --build
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8787/
```

1. Open http://127.0.0.1:8787/.
2. Select your location on the map. To move the map first, enter a public place, address or decimal `latitude, longitude`. Press Enter or Search, choose a result and select your position near the blue marker. Back discards the change.
3. Set **Floor** with the minus and plus buttons or type a floor from 1 to 150. The height is measured above ground. Select a landmark in the direction you face.
4. Drag your location pin to move it without changing direction. To choose both points again, select **Move pin**. This keeps the floor and zoom.
5. Select **View sky** to save. Back discards edits. A different floor replaces a custom eye height with the estimate. Drag to change direction. Scroll to zoom at the pointer. The direction can drift near the poles or at the tilt limits. Scroll sideways or use Shift + scroll to turn.

Use `docker compose stop` and `docker compose start` to stop and start the services. The web service starts without waiting for the orbit update.

In Layers, use **Surroundings** to turn **Buildings** or **Streets and land cover** on or off. If data is missing, enabling a layer requests it from Overpass using rounded coordinates. The switches share the settings in **Settings → Surroundings**.

## GitHub Pages and Docker

The same source serves both targets. On `*.github.io`, Skywindow searches a bundled [GeoNames](https://www.geonames.org/) city index first. Submitting other names or addresses sends the query to [Photon](https://photon.komoot.io/). Coordinates stay local. The satellite layer is off by default. Enabling it allows the browser to request orbits from Orbit Data without coordinates and cache verified data for six hours. See [sources and licenses](sources.html).

Other hosts use the local configuration described below. Docker uses Nominatim for text search and background services for catalogs. The sky opens before those services finish. The Milky Way texture and black hole mass table are optional local files. Keep them out of Git. The updater can load the base black hole catalog. Controls for missing catalogs stay hidden.

## View

Open Settings and select a topic. Select ‹ Settings to return to the same topic in the list. Select ×, press Escape or tap the sky to close the panel. This tap does not select an object or stop tracking.

- **Sky objects** controls stars, planets, constellation lines, markers and the grid. Open Star catalog & brightness and turn off Full catalog to set a magnitude limit.
- **Appearance** controls the sky style, Milky Way, sunlight, haze and star effects.
- **Information** controls hints and label fields for the sky, satellites and buildings. Hiding details preserves individual choices.
- **Satellites** controls visibility, filters, paths and the next pass.
- **Surroundings** controls buildings, streets and land cover. Opening the topic does not request map data.
- **Location & view** controls direction, floor, eye height and zoom. Move toward Wider to see more sky or Closer to enlarge objects. The map has the same zoom control.

Drag the compass in Location & view to turn the camera. Use the arrow keys for one degree or hold Shift for ten degrees. Adjust Tilt and Zoom to preview the sky while the panel stays open. The sector shows the horizontal camera angle and direction. Choose Save this view as Home to remember the current direction, tilt and zoom. Zooming again changes the current view only. Home restores the saved frame and preserves time and layers. Select the clock for time controls.

### Observation modes

Move the pointer or tap the sky to show the bottom dock. Select the stacked layers to change sky visibility. You can change several layers without closing the panel. Turn Constellations on for permanent lines. Turn it off to show lines only on hover or when you open a star card. To hide lines completely, choose Settings → Sky objects → Constellation lines → Off.

Use the information button next to Layers to switch between Explore and Science.

- Explore shows a short description when you point directly at an object. The description disappears with the idle controls. Select the object to open a card.
- Science adds labels and shows HIP identifiers, spectral classes and color indices in star hints when available. Choose label fields in Information. Bright names use larger, stronger text. HIP numbers have wider spacing and lower contrast. Magnitude suffixes are dimmer than names. Point at a star for a full contrast title. Zoom in to see fainter labels.

Select Settings → Clean sky to hide overlays while keeping your mode and layer choices. Point at an object for a short name. Choose Settings → Restore overlays to return. Showing lines also restores overlays. Existing Ambient profiles open Explore with Clean sky active.

Hover for a visual summary. Select an object to open its dossier. Illustrations are schematic. The illuminated fraction follows the simulated date. Orientation is illustrative. Clean sky keeps the short hint.

In a star dossier, point to the constellation name or focus it with Tab to highlight its lines. Tap the name to toggle the preview. The star stays selected. With lines off or Clean sky active, the name is plain text. Search for the constellation by name to open its own dossier.

Light times use [the speed of light](https://physics.nist.gov/cgi-bin/cuu/Value?c) and catalog distances or model ranges. A radio reply assumes no delay. The [Voyager 1 comparison](https://voyager.jpl.nasa.gov/pdf/2073_Voyagerposter_back_AS.pdf) uses a constant 17.3 km/s over the same straight line. These are scale comparisons, not trajectories. They ignore motion, acceleration and cosmic expansion. Distant host estimates use [3.26 million light-years per Mpc](https://science.nasa.gov/universe/glossary/).

Reference scales use the [Moon’s apparent width](https://science.nasa.gov/mission/hubble/multimedia/hubble-glossary/) of about 30 arcminutes, a [typical ISS altitude](https://explorationscience.esa.int/platforms/international-space-station/) of 400 km and twice the [Schwarzschild radius](https://web.mit.edu/8.962/www/lecnotes/8_962TA-lec-all.pdf), about 5.9 km in diameter per solar mass for a non-rotating black hole.

Turning off hints does not prevent you from opening cards. In Explore and Science, point or click within two CSS pixels of any visible star. Adaptive selection is on by default. It extends the radius to six CSS pixels for stars up to magnitude 5 at 90° or wider, 6 at 60°, 8 at 30° and 10 at 15°. At 5° or closer, you can select any visible star. The brighter star wins an equal-distance tie. To extend the radius to six CSS pixels for all stars at any zoom, open Settings → Sky objects → Star catalog & brightness and turn off Adaptive selection. This switch does not change the sky, label density, search results or touch targets.

Press `/` or select Search. Enter a name or a Hipparcos identifier. Select Search results on a card to return to the query. The query stays in memory until you reload. Click outside a card or search to dismiss it. Escape also closes it. A card can offer to enable a hidden layer. This action saves the preference and checks visibility again. Results describe the sky at the time above the list. Objects outside the view can be above the horizon. Center turns the camera once. Track follows the object. Drag, zoom or select Home to stop tracking.

After a flight, a ring and name mark the object for four seconds. For a blocked object, select Show direction. A dashed ring marks its position behind a building. A down arrow marks its bearing at the horizon if the object is below it. The rise estimate ignores buildings. The clear time accounts for loaded buildings.

For a hidden star or planet, the app checks the line of sight every five minutes for 24 hours. Select the dated action to pause at the first clear sample. The estimate can miss short gaps. It does not predict naked-eye visibility.
A sky survey shows a field around a star, not its surface. External links open only on request. The survey link sends celestial coordinates, not your location.

Select the clock to open Time. Dates and times use the device time zone. Choose a date or time to pause the sky. The day buttons keep the selected hour. Today selects the current date. LIVE returns to the current date and time. The slider moves up to 12 hours from its center time.

Select sunrise, solar noon or sunset to see the sky at that time on the selected day. The calculation uses a flat horizon. In LIVE, the night preview uses the night in progress or the next night. If you choose a date, the preview starts at sunset on that date. Check both dates before you start. The action is unavailable without a complete night.

Watch sunset to sunrise starts at 600 times normal speed. Pause and resume the preview or select Stop to keep the displayed time. Playback pauses at sunrise. The simulation does not change the validity period of satellite data.

The full catalog option removes the magnitude filter. The local catalog contains 5,044 stars through magnitude 6 and 112,910 additional HYG stars with HIP identifiers. The faintest entry is 14.08. Coverage is not complete to that magnitude. Star colors approximate the catalog B−V indices. A neutral white point indicates a missing index. The display does not reproduce the measured spectrum.
The sky model ignores clouds, light pollution and atmospheric refraction. Celestial keeps stars visible by day. Natural hides them in daylight. Deep Night removes sunlight.
The app enlarges the Sun and Moon. Twinkling simulates changes in brightness near the horizon.

### Sky ruler

Turn on Sky Ruler in Discover or Shift-click the first object. Select another object to measure the pair. Each new selection starts from the previous endpoint. Selecting the same endpoint again keeps the pair. Turn the switch off, press Escape in the sky or select × above the dock to stop and clear both points. Press Escape again to leave an active Discover filter. Clean sky hides the ruler. Reloading clears it.

Short arrows indicate apparent direction, not speed. Hover for the usual path. A mint line and ↓ mean the angle decreases. Amber and ↑ mean it increases. A steady angle does not mean the objects are stationary. Physical separation is approximate and requires both ranges.

The next minimum is an estimate in simulation time. The search samples each second for one minute for satellite pairs or a satellite and another object. Otherwise it samples every two minutes for two hours. It can miss short events. It does not check future visibility or predict a transit.

## Sky catalogs

Galaxies and Black holes are off by default. In Explore or Science, enable either layer independently of Stars. Blue ellipses mark galaxies and groups. Copper rings mark black hole systems. These symbols show catalog directions, not observed shapes, sizes or light. Clean sky hides the symbols. The sky style does not simulate their optical visibility.

Zoom in for fainter galaxies. The filter uses V magnitude when available, otherwise B. Open Settings → Sky objects → Black hole markers to adjust the markers. Adaptive visibility starts at one billion solar masses at 90° and decreases to one million at 30°. Systems without masses appear at 30° or closer, or at 15° for candidates. Show candidates is off by default. Candidates use dashed rings. Turn off Adaptive visibility to remove zoom limits. A minimum mass always excludes objects without measurements. At 5° the galaxy filter includes entries without a magnitude. The horizon and buildings still block markers. Use Search for names or identifiers such as M31, NGC 224 and M87*. A galaxy and its central black hole can share a direction. Select them separately in Search.

Scale markers by mass uses a logarithmic scale with diameters of 4–13 CSS pixels. Unknown masses use the smallest ring. Turn scaling off for uniform 6-pixel rings. In Science, enable Mass labels to show compact values where space permits. M☉ means solar masses. M and B before the unit mean million and billion. Hover for a summary or open the card for uncertainties, distances and references.

Open Settings → Sky objects → Local catalogs for counts and local snapshot dates (UTC). These are not observation dates. The browser reads local data on startup and checks local file dates every minute. Static hosting uses the bundled files unless you supply updated snapshots. The bundled star files are the fallback when `data/star-catalog.json` is absent.

Compose starts the `catalogs` updater independently of the web server. It checks sources at startup and once a day. It uses conditional requests when supported. Otherwise it compares SHA-256 digests after download. It rejects incomplete catalogs, invalid positions and shrinking snapshots. An update replaces one complete JSON file at a time in a separate volume. A failed update keeps the previous file. Check `docker compose logs --tail 10 catalogs`. The web server mounts the volume read-only. The updater does not receive your location.

To refresh a static installation, run `python3 -B scripts/update-catalogs.py --output /path/to/served/data` with Python 3.11 or later. Do not use the repository as a runtime cache. Select a single catalog with `--catalog galaxies`, `--catalog black-holes` or `--catalog star-catalog`.

## City and privacy

Place search sends only submitted text to [Nominatim](https://operations.osmfoundation.org/policies/nominatim/), not keystrokes or saved observer coordinates. Do not submit private data. Decimal pairs are parsed locally. Moving the map requests tiles for the new area. Search results © OpenStreetMap contributors, ODbL.

The public endpoint is for light, interactive use only. The local viewer caches results in memory and spaces requests across tabs in one browser profile. It requires Web Locks and local storage for online search. For shared hosting, configure `data-endpoint` on `#placeSearch` in the served HTML to use a compatible provider or a proxy with global caching and rate limiting. The public limit is one request per second across the whole application. Do not enable autocomplete.

The browser stores your location and settings in local storage. Other people with the same browser profile can see them.
The map requests tiles from OpenStreetMap. Turning on Buildings, Streets and land cover or Roads without saved data, or requesting map data explicitly, sends a location to [Overpass](https://overpass-api.de/).
The browser rounds the coordinates to three decimal places for this request. It uses your exact position locally.

In Layers → Surroundings, turn on Full sky to explore both hemispheres. Drag up to look straight down. The switch is also in Map options. It hides the ground and buildings in the sky view without changing your layer choices. Turn it off to restore them. Search, Discover, Track, paths and the ruler work below the horizon. Negative altitude still means the Earth blocks the real view. Shared Sky, local passes and flare predictions use physical horizons. To save Home, keep the tilt at or above −85°.

Open Layers → Map options. Enable Streets and land cover to load the ground map. Select Roads and map data → Load and show roads to find a street from your floor. With saved map data, select Show nearest road. The viewer samples road centerlines every two meters and checks the loaded buildings. Home restores your view. Select Load ground map to load streets and land cover without moving the camera. Drag the sky upward to look down. The browser stores ground features separately. Update ground map requests fresh data. Panning and zoom use local data. When editing a building height, save it locally or use × to discard the edit. A tap outside preserves the draft.

The ground layer uses mapped ways. It estimates road widths by type when numeric widths are absent. It excludes bridges, tunnels, multi-level junctions and multipolygon relations. Residential areas do not define individual properties. Decorative street lights are optional, not surveyed lamp positions.

Each query covers 800 m. The model includes buildings within 700 m of the observer.
The browser stores the data in IndexedDB. It can reuse the data offline. The load button uses the cache for seven days.
For older records without addresses, use the button to update buildings and addresses.

- Set your floor or enter your eye height in meters. The model adds 3 m per floor above the first floor to 1.5 m.
- Select a building to inspect it on the map or correct its height locally. The app does not edit OpenStreetMap.
- The model uses `height`, then `building:levels` times 3 m. If neither value exists, it uses 6 m.
- Labels use addresses or names from building outlines. Distant labels have less contrast. The app does not infer street names.
- The model uses flat ground, flat roofs and closed building outlines. It excludes complex relations, trees and terrain.
- Your own building does not block the sky. The plan appears and fades with the bottom controls, including in Full sky and Clean sky. It shows both sectors even without map data. If a loaded footprint contains your location, the plan includes it. Show my walls in the sky controls only the projected walls. North is up. The outer gold sector shows the saved Home bearing and width. The inner mint sector follows your direction and zoom.
- The ground texture and contact shadows are visual aids. Optional window lights are decorative. They do not indicate occupancy.

## Satellites

Enable Satellites in Layers. Press **S** in the sky view to mark each visible satellite with a faint turquoise ring. The rings follow the dots for 10 seconds, then fade out over 2 seconds. Press **S** again to restart the timer. The timer runs even when the sky clock is paused.

The dashed line connects you to the satellite. The solid line shows its height above a spherical Earth. A line through Earth means the satellite is below the horizon. Orbital speed is inertial. The approximate period uses the mean motion in revolutions per day.

Mission categories and launch dates come from [GCAT, J. McDowell](https://planet4589.org/space/gcat/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We select identifiers, dates and categories from the [payload table](https://planet4589.org/space/gcat/tsv/cat/psatcat.tsv). Download it and run `python3 -B scripts/build-missions.py psatcat.tsv` to rebuild the supplement. We match both identifiers. A mission type does not imply operational status. See [SpaceX](https://www.spacex.com/sites/starbase) and [NASA](https://www.nasa.gov/international-space-station/space-station-facts-and-figures/).

Select Satellites → Show next pass to follow a predicted satellite. The search starts now, not at the simulated time. It checks every 30 seconds for 12 hours and can select a current pass. LIVE stops satellite tracking and returns to the current time. The count in view excludes markers behind buildings and merges nearby markers.

Run `python3 scripts/update-satellites.py` with Python 3.11 or later. The script checks the digest and count from [Orbit Data](https://orbit-data.mikepreston.org/v1/status/gp/active.json) for the [CelesTrak active catalog](https://orbit-data.mikepreston.org/v1/gp/active.json). It keeps the old file if validation fails. Use `--file` to import a complete active CSV or OMM JSON file. Use `--watch` for six-hour checks. The browser reads the local file at startup and once per hour.

Compose starts the orbit updater with the viewer. It checks at startup and every six hours. The web server reads only `satellites.json` from the `skywindow-orbits` volume. An empty volume uses a local snapshot if present. Otherwise the viewer checks again each minute until the updater supplies one. A failed download leaves the last validated file in place. Other catalog updates use the separate `catalogs` volume. Use `docker compose logs --tail 5 orbits` to check the updater.

The services use a project bridge with an MTU of 1280 bytes for compatibility with tunnel networks. On Linux, set `SKYWINDOW_NETWORK=host` only if the bridge cannot reach the data sources and you accept host network access for both updaters. Keep the web service on localhost. To reuse an existing writable cache, set `SKYWINDOW_CACHE` to its volume name before running Compose.

Planet positions use the bundled Astronomy Engine for the observer and simulation time. Star positions use local catalog coordinates. Neither model receives live measurements. Rebuild the image to install a new model or change the source versions.

The browser calculates satellite positions from orbital elements, not live telemetry. It hides orbits at least 72 hours from their epoch.
The optional path shows the next two minutes. Brightness depends on distance and the shadow of Earth. A marker does not guarantee visibility.

## Hosting and sources

Use an HTTPS proxy for public access. For static hosting, serve only `index.html`, `js/`, `css/`, `vendor/` and `data/`.
The Docker build gives the viewer HTML, scripts, styles and vendor files one release identifier. The server sends HTML with `Cache-Control: no-store`. The generated HTML links to immutable files under `assets/<release>/`. A normal reload picks up the new viewer without clearing local preferences. Catalog URLs stay outside this path. If you host the raw source files instead of the Docker image, configure your server to revalidate HTML, CSS and JavaScript.

Check the [tile policy](https://operations.osmfoundation.org/policies/tiles/) and the terms of each data source before public use.

- Map and buildings: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
- `data/galaxies.json`: [OpenNGC, Mattia Verga](https://github.com/mattiaverga/OpenNGC), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The adapted data retains that license. The main NGC/IC table supplies 10,482 individual galaxies and 268 pair, triplet and group entries. These are catalog records, not a count of unique galaxies in the universe.
- `data/black-hole-masses.json`: a static supplement, not a daily source. The 65 additional systems use [McConnell & Ma (2013), Table A1](https://arxiv.org/abs/1211.2816) dynamical measurements, 68% intervals, methods and adopted distances. This is a historical selection, not the latest estimate for each object. Only unique NGC/IC matches are included. NGC 1399 has conflicting measurements and is excluded. Positions use the host centers from OpenNGC (attribution and CC BY-SA 4.0 above), not resolved black holes. The two existing entries use [EHT VI](https://arxiv.org/abs/1906.11243) for M87* and [GRAVITY](https://arxiv.org/abs/2112.07478) for Sagittarius A* (statistical uncertainty only). The latter uses the signed J2000 position in [Reid & Brunthaler](https://arxiv.org/abs/astro-ph/0408107) instead of the base declination. Review redistribution rights before publishing. Without the supplement the base catalog remains available.
- `data/black-holes.json`: [BlackCAT](https://www.astro.puc.cl/BlackCAT/transients.php), [Corral-Santana et al. 2016, A&A 587, A61](https://www.astro.puc.cl/BlackCAT/citation.php). The bundled transient table has 75 systems. The viewer separates the 20 bold entries from the 55 candidate entries. The two base supermassive targets Sagittarius A* and M87* use published coordinates from [eht-imaging](https://github.com/achael/eht-imaging/blob/main/ehtim/const_def.py). This is not a census of supermassive black holes or persistent binaries. Check data redistribution rights before publication.
- `data/hyg.json`: [HYG 4.1, David Nash](https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). This adapted subset retains the same license. It excludes HIP identifiers already in `stars.json`. Each row contains right ascension in degrees, declination, magnitude, B−V, HIP number, name or designation, distance in light-years, spectrum and constellation. Unknown color indices and distances are null. Source CSV SHA-256: `d9f69fd86bbf90a4e4d52b4c5c53eacfa6dfc0bfdef85bfd94f095e0bebe4ebd`.
- `data/stellar.json`: [HYG 4.1, David Nash](https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). This subset retains the same license. It maps Hipparcos IDs to a name or designation, distance in light-years and spectral class. It excludes unknown distances.
- `data/milky-way.png`: five [d3-celestial Milky Way contours](https://github.com/ofrohn/d3-celestial/blob/master/data/milkyway.json). [Olaf Frohn credits Jose R. Vieira](https://github.com/ofrohn/d3-celestial/blob/master/readme.md) for the Milky Way Outline Catalog. The library uses the BSD license. Check the separate terms for the original contours before redistribution. The local texture combines the levels with soft edges in J2000 coordinates. It is not a photograph.
- Stars and constellation lines: [d3-celestial](https://github.com/ofrohn/d3-celestial), Olaf Frohn, BSD. See `vendor/celestial-LICENSE.txt`.
  The star data comes from XHIP, Anderson and Francis (2012), V/137D. It includes J2000 coordinates, magnitude, B−V and HIP identifiers.
- [Astronomy Engine 2.1.19](https://github.com/cosinekitty/astronomy) and [satellite.js 6.0.1](https://github.com/shashwatak/satellite-js): MIT. [Leaflet 1.9.4](https://leafletjs.com/): BSD. See `vendor/` for licenses.

## Checks

Run `node --test tests/full-sky.browser.mjs` with Playwright against the local viewer. Run `node --test tests/ruler.browser.mjs` with Google Chrome and Node 24 against the local viewer. For the camera baseline alone, run `node --test --test-name-pattern=pan tests/ruler.browser.mjs`.

```sh
for f in js/*.js; do node --check "$f" || exit 1; done
node --test tests/*.test.mjs
python3 -B -m unittest discover -s tests -p test_catalogs.py
OPENSPEC_TELEMETRY=0 openspec validate --all --strict
```

Use `node --test tests/*.integration.mjs` for the additional data checks when local snapshots of satellites, black holes and masses are installed. Run `node --test tests/pages-map.browser.mjs tests/orbits.browser.mjs tests/constellation.browser.mjs` for the static providers and constellation preview.

With Playwright and its Chromium browser available to Node, run `node --test tests/menu.browser.mjs`. The menu tests serve local files in an isolated browser and block requests to map providers.

Against a running Docker web service, run `node --test tests/assets.browser.mjs`. Set `SKYWINDOW_URL` for a test instance on a different local HTTP port. The test primes an isolated browser cache with old assets and reloads the viewer through a local proxy.

Run `node --test tests/map.browser.mjs` to check observer setup with simulated place responses and blocked map tiles.

With the local black hole and mass snapshots, run `node --test tests/black-holes.browser.mjs` to check marker coverage, inspection and settings on desktop and mobile.

Run `node --test tests/selection.browser.mjs` against the same service to compare star selection and labels at two zoom levels. It uses a fixed UTC time, an isolated profile and a 465-point pointer grid.

1. Select a landmark due north. Check that the heading is N and Science shows 0°.
2. Disable satellites. Reload the page. Check the heading and the satellite switch.
3. Block the orbit request. Check that stars remain visible and the satellite settings show an error.
4. On floor 5, check that the model uses 13.5 m for eye height.
5. Set a nearby building to 12 m, then to 18 m. Its roof must move from below the horizon to above it.
6. Reload immediately. Check the height. Reset the correction.
7. Rotate the view across north. Check that buildings do not disappear at the boundary. Restore the original view.
