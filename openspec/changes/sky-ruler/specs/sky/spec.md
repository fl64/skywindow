## ADDED Requirements

### Requirement: Live sky ruler

The viewer SHALL measure angular separation from sky directions and show physical separation only with known ranges. It SHALL show apparent motion and angular rate when samples permit. It SHALL report the next sampled local minimum and time to it only when bracketed.

#### Scenario: Choose two objects

- **WHEN** the observer Shift-clicks a marker and clicks a different marker
- **THEN** a dashed line joins the visible pair and short arrows indicate apparent direction
- **AND** the dock shows their names and angular separation

#### Scenario: Simulation clock

- **WHEN** the clock pauses or jumps
- **THEN** measurements follow simulation time and never retain a forecast from another time interval

#### Scenario: Hidden endpoint

- **WHEN** one or both objects leave the frame or go below the horizon
- **THEN** the line disappears but the viewer SHALL update the measurements without moving the camera or changing layers
- **AND** unavailable orbit data hides invalid readings without clearing the pair
- **AND** the line returns when both markers are visible

#### Scenario: Start from Discover

- **WHEN** the observer selects Sky Ruler in Discover
- **THEN** the viewer SHALL accept two successive clicks or taps without Shift
- **AND** Escape or the close button can cancel before either selection

#### Scenario: Cancel independently

- **WHEN** the observer presses Escape in the sky or selects the ruler close button after either pick
- **THEN** the ruler disappears without leaving Discover or changing the clock
