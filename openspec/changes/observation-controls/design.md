## Decisions

Read existing Ambient preferences as Explore with Clean sky active. Keep this flag independent of the two modes. Preserve the choice on reload until the observer restores overlays. Reveal hidden layers when explicitly requested. Do not silently disable the saved constellation choice.

Use named SVG buttons in one dock. Keep the time visible in a separate row on narrow screens. Reuse the existing panel for Layers. Each switch updates the same preference as the corresponding detailed control. The constellation switch enables permanent lines or returns to hover. The full Off choice remains in Sky objects. Escape and an outside tap dismiss the panel without acting on the sky. Show brief names on a clean sky. Hints can be disabled independently of deliberate clicks.

## Risks

A hidden panel must not block taps. Keep controls accessible on narrow screens. Blend from a single snapshot only during transitions and bypass it for reduced motion. Verify idle behavior, a paused camera, disabled layers and old preferences.

## Camera preview

Keep the compass and sliders together above the location fields. Convert pointer coordinates relative to the compass center to a bearing. Ignore the center where the angle is undefined. Retain the current effective tilt while zooming after a manual tilt. Reuse local view persistence and the existing explicit Home action.
