## ADDED Requirements

### Requirement: Apparent motion of one object

The viewer SHALL show a thin translucent arc with fading ends for a hovered or tracked star, planet, Moon or Sun. It SHALL use local astronomical positions and simulation time.

#### Scenario: Inspect a star

- **WHEN** the pointer stays on HIP 35907 for 500 ms while time is paused
- **THEN** the arc fades in with a dashed past, solid future and small device-time marks

#### Scenario: Change scale or speed

- **WHEN** the observer zooms or accelerates playback
- **THEN** the arc follows the displayed instant and selects 10, 30 or 60 minute ticks from projected motion
- **AND** at most four non-overlapping time labels appear on desktop and three on phones

#### Scenario: Obstruction

- **WHEN** a segment crosses a roof or the horizon
- **THEN** only the unobstructed sky portion is visible
