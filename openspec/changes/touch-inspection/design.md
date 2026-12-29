## Decision

Resolve the touch target on release, but wait for the canvas click before opening the dialog. Opening it sooner can cause the browser to target a newly exposed control. Do not delay the next deliberate action or cancel clicks globally. Keep mouse inspection on pointer release.

## Boundaries

A new gesture or cancellation clears pending touch selection. Losing capture normally precedes the click and must not discard a completed tap. A drag, a tap to close settings and a wake-up tap must not open a dialog. Preserve the existing object and building filters. No per-frame work, saved state or observer data is added.
