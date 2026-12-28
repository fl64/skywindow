## ADDED Requirements

### Requirement: Explore the sky

Explore SHALL support hover, touch cards, local search, centering and tracking. Science SHALL support labels. The app SHALL distinguish survey fields from object photos and use real data for the optional Milky Way.

#### Scenario: Selection

- **WHEN** the observer picks a visible star
- **THEN** the card identifies the star and provides a sky survey action

#### Scenario: Hidden object

- **WHEN** the selected object is below the horizon or behind a building
- **THEN** the app reports the obstruction

#### Scenario: Follow

- **WHEN** the observer drags while tracking
- **THEN** tracking stops without a jump

#### Scenario: Figures

- **WHEN** the observer selects hover-only lines
- **THEN** only the focused constellation appears

#### Scenario: Next clear line of sight

- **WHEN** a star or planet lies below the horizon or behind a loaded building
- **THEN** the card reports the first clear sample within 24 hours if there is one, without a claim of naked-eye visibility
