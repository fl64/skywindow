## Context

Ground data can be absent, disabled or out of view. Far more faint stars can slow camera movement and obscure bright objects.

## Goals / Non-Goals

Keep real mapped geometry, existing HIP records, saved cutoffs and local-only search. Do not claim spectral accuracy or catalog completeness.

## Decisions

Sample road segments and reject sight lines through loaded walls. Allow a steep downward tilt. Improve the near ground without creating roads. Use the existing local HYG source. Give the original catalog priority. Keep the extra file optional. Use smaller, dimmer points for faint stars and a continuous illustrative palette.

## Risks / Trade-offs

Check occlusion, cached data, Home, missing maps, search, camera motion, old limits and startup without the extra file. Refresh data without overwriting the running orbit snapshot.
