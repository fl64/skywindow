## ADDED Requirements

### Requirement: One zoom control

The map and viewer SHALL offer one zoom slider from Wider to Closer. The wheel SHALL start at the actual visible zoom.

#### Scenario: Zoom in

- **WHEN** the observer moves toward Closer
- **THEN** objects grow without an inactive range caused by a second limit

#### Scenario: Pan with a wheel

- **WHEN** the observer scrolls horizontally or holds Shift while scrolling vertically over the sky
- **THEN** the camera turns without changing zoom, tilt or time
