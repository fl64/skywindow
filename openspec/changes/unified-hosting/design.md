## Decisions

Select Pages on github.io hosts. Use bundled catalogs, Photon and opt-in Orbit Data there. Local servers keep Nominatim and local update services. Cache validated responses without exposing observer coordinates. Do not fork the renderer, change stored preferences or block startup on optional catalogs.

Use a project bridge with an MTU of 1280 bytes for both update services. Keep the optional network override and the loopback binding. A failed transfer must not replace a validated catalog.
