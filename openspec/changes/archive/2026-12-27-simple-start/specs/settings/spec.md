## ADDED Requirements

### Requirement: Secondary controls

Settings SHALL keep common observation actions visible and group fine adjustments without resetting their values.

#### Scenario: Open a group

- **WHEN** an observer changes a label field, collapses its group and opens it again
- **THEN** the field keeps the selected value

#### Scenario: Quick settings

- **WHEN** an observer opens Settings
- **THEN** the main layers and sky style are immediately available and All settings opens the complete controls

## MODIFIED Requirements

### Requirement: Grouped controls

The app SHALL group settings by observer, field of view, sky, satellites, city, time and visual effects.

#### Scenario: Dependent options

- **WHEN** the user disables satellites
- **THEN** the controls for satellite paths and the shadow filter stay in place but become disabled

### Requirement: Inline settings

All settings SHALL keep all seven headings in one scrollable panel and expand at most one section at a time.

#### Scenario: Switch sections

- **WHEN** an observer opens Sky while City is open
- **THEN** City collapses and Sky expands under its own heading without a page change

#### Scenario: Collapse the current section

- **WHEN** the observer activates the expanded heading again
- **THEN** all sections collapse and the panel stays open

#### Scenario: Hide the star layer

- **WHEN** an observer hides catalog stars
- **THEN** the magnitude filter stays in place but becomes disabled without changing the saved cutoff or the planet layer
