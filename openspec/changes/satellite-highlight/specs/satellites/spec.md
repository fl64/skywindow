## ADDED Requirements

### Requirement: Temporary satellite rings
The sky viewer SHALL respond to the physical S key across keyboard layouts with a temporary visual cue. The cue SHALL preserve layer settings, selection and orbital positions.

#### Scenario: Locate moving satellites
- **WHEN** an observer presses S in the sky view
- **THEN** thin translucent turquoise rings fade in and follow the visible satellite dots only
- **AND** the tracked satellite retains its distinct outline

#### Scenario: Paused or accelerated sky
- **WHEN** ten real seconds have elapsed since the last press
- **THEN** the rings fade out over two real seconds regardless of playback speed

#### Scenario: Renew the cue
- **WHEN** the observer presses S again before the rings disappear
- **THEN** the ten-second interval restarts without a flash or a second set of rings

#### Scenario: Unrelated input
- **WHEN** the observer types in a field, uses a browser shortcut or holds the key down after the first press
- **THEN** this input does not start or renew the cue

#### Scenario: No satellite layer
- **WHEN** the observer presses S with satellites disabled
- **THEN** the layer stays disabled and the shortcut does not request orbit data
