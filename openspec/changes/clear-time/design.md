## Context

The old clock returns to live time after a one-day offset. The observer needs a clear distinction between today, a simulated date and live time.

## Goals / Non-Goals

Keep the primary view quiet. Do not fetch a time zone or new orbits for the selected date.

## Decisions

Use device calendar boundaries, not fixed 24-hour days. Calculate events once per date and site. Show the night in progress in LIVE; an explicit date selects its sunset. Preserve the end instant across speed changes. Use native date and time inputs. The clock is session-only.

## Risks / Trade-offs

Handle leap days, year boundaries, missing events, device time zones and narrow screens. A date away from the orbit epoch can have no valid satellites.
