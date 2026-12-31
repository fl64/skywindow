## ADDED Requirements

### Requirement: Plan sectors

The north-up plan SHALL distinguish Home from the current camera by color and radius.

#### Scenario: Plan sectors

- **WHEN** the observer pans across north and zooms
- **THEN** the mint sector follows the camera and the gold sector retains the Home bearing and field width

### Requirement: Dock plan

The plan SHALL follow the observation dock in all sky modes. The wall overlay switch SHALL affect only the sky projection.

#### Scenario: No building data

- **WHEN** the dock appears in Full sky or Clean sky without a containing footprint
- **THEN** both sectors appear without a building or a map request

#### Scenario: Pause and resume interaction

- **WHEN** the dock fades while time is paused and the observer moves the pointer again
- **THEN** the plan fades and returns with the dock, including any available footprint
- **AND** the plan clears the ruler and tour controls on a narrow screen
