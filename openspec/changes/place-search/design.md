## Decisions and boundaries

Send text only on submit to the configured Nominatim search endpoint. Show attribution and a privacy notice. Limit requests, cache in memory and parse decimal coordinates locally. Never include the observer position. Keep the existing map tile layer. No sky rendering work is required.

Cancel on edits, reset and exit. Ignore obsolete responses and render names as text. Selecting a result clears the draft origin and bearing so the next click selects a location, not a landmark. Keep saved settings until confirmation.
