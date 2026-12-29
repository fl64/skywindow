## MODIFIED Requirements

### Requirement: Grouped controls

Settings SHALL group sky objects, appearance, information, satellites, surroundings and location with zoom. The clock SHALL open time controls.

#### Scenario: Dependent options

- **WHEN** the user disables satellites
- **THEN** the controls for satellite paths and the shadow filter stay in place but become disabled

#### Scenario: Browse surroundings

- **WHEN** an observer opens Surroundings
- **THEN** the panel explains map requests before any load action and sends no request

### Requirement: Inline settings

Settings SHALL show one topic list and one selected topic at a time.

#### Scenario: Hide the star layer

- **WHEN** an observer hides catalog stars
- **THEN** the magnitude filter stays in place but becomes disabled without changing the saved cutoff or the planet layer

#### Scenario: Switch sections

- **WHEN** the observer returns from Surroundings and selects Sky objects
- **THEN** only Sky objects is visible

#### Scenario: Collapse the current section

- **WHEN** the observer selects Settings in the section header
- **THEN** the panel shows the topic list

#### Scenario: Return

- **WHEN** the observer selects Back
- **THEN** focus returns to the topic in the list

### Requirement: Observation dock

The dock SHALL provide Home, Search, live time, clock, Settings and supported full screen. Mode and information SHALL be in Settings.

#### Scenario: Narrow screen

- **WHEN** the viewer opens at 320 CSS pixels wide
- **THEN** the dock fits without horizontal scrolling and the stop action sits above it during tracking

#### Scenario: Clock

- **WHEN** the observer opens the clock and presses Escape
- **THEN** the panel closes and focus returns to the clock

### Requirement: Secondary controls

Settings SHALL keep fine adjustments within the corresponding topic and preserve their values.

#### Scenario: Open a group

- **WHEN** an observer changes a label field, collapses its group and opens it again
- **THEN** the field keeps the selected value

#### Scenario: Quick settings

- **WHEN** the observer opens Settings
- **THEN** the viewer offers direct access to Sky objects and Appearance without a second menu

#### Scenario: Disable stars

- **WHEN** the observer hides stars
- **THEN** the catalog controls become unavailable without changing the saved cutoff

### Requirement: Return to observation

The viewer SHALL close the panel or top read-only dialog on an outside click or tap without selecting an object or stopping tracking.

#### Scenario: Close over a star

- **WHEN** the observer clicks a star while settings are open
- **THEN** settings close without opening the object or stopping tracking

#### Scenario: Close search

- **WHEN** the observer taps outside Search
- **THEN** Search closes and the tap has no other effect

#### Scenario: Edit a height

- **WHEN** the observer clicks outside a building card after editing its height
- **THEN** the unsaved value stays available and the stored height does not change
