## ADDED Requirements

### Requirement: Explicit home frame

The viewer SHALL display the effective horizontal angle as a sector and a number. The observer SHALL be able to save the current direction, tilt and angle as Home without changing time or layers.

#### Scenario: Save a view

- **WHEN** an observer saves a frame, zooms again, reloads and selects Home
- **THEN** the saved frame returns

#### Scenario: Preview zoom

- **WHEN** an observer adjusts zoom without saving Home
- **THEN** the sector reflects the current angle and Home keeps its previous value
