## ADDED Requirements

### Requirement: Exploration below the horizon

Full sky SHALL allow Discover, search, tracking, paths and measurement in both hemispheres. Shared Sky SHALL still require both physical horizons.

#### Scenario: Exploration below the horizon

- **WHEN** a tracked star crosses zero altitude in Full sky
- **THEN** tracking continues and a measurement to a second star retains both endpoints

### Requirement: Continuous measurements

Discover SHALL provide a Sky Ruler switch with a ruler icon. It SHALL keep the tool active after a measurement.

#### Scenario: Choose three objects

- **WHEN** the observer selects A, B and C in sequence
- **THEN** the line, names, angle, available distance and motion change from A–B to B–C
- **AND** selecting C again or receiving a late reply for A cannot change the pair

#### Scenario: Leave an active mode

- **WHEN** the observer turns the switch off, presses Escape on the sky or closes the ruler
- **THEN** the viewer clears both endpoints and restores ordinary selection
- **AND** Escape on the sky with no ruler exits the active Discover filter

## MODIFIED Requirements

### Requirement: Explore the sky

Explore SHALL support hover, touch cards, local search, centering and tracking. Science SHALL support labels. The app SHALL distinguish survey fields from object photos and use real data for the optional Milky Way.

#### Scenario: Selection

- **WHEN** the observer picks a visible star
- **THEN** the card identifies the star and provides a sky survey action

#### Scenario: Hidden object

- **WHEN** Full sky is off and the selected object is below the horizon or behind a building
- **THEN** the app reports the obstruction

#### Scenario: Follow

- **WHEN** the observer drags while tracking
- **THEN** tracking stops without a jump

#### Scenario: Figures

- **WHEN** the observer selects hover-only lines
- **THEN** only the focused constellation appears

#### Scenario: Next clear line of sight

- **WHEN** Full sky is off and a star or planet lies below the horizon or behind a loaded building
- **THEN** the card reports the first clear sample within 24 hours if there is one, without a claim of naked-eye visibility
