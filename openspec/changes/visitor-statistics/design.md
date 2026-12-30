## Data boundary

Send one [GoatCounter request](https://www.goatcounter.com/help/pixel) from a separate local module. The default script includes the page query in q. Instead, send a fixed path and only the origin of an external HTTP referrer. Omit cookies and the Referer header. GoatCounter receives the network IP and browser headers. A missing referrer stays unknown. This excludes campaign parameters.

## Failure and scope

Require the exact Pages origin and viewer path. Local copies stay silent. Never wait for the response in the viewer or retry a lost response. Blockers can reduce counts. The Statistics link relies on GoatCounter access settings.
