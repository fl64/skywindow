## ADDED Requirements

### Requirement: Initial floor

The setup map SHALL accept integer floors from 1 to 150 and show the corresponding eye height.

#### Scenario: Confirm

- **WHEN** an observer selects a location, direction and different floor and opens the sky
- **THEN** the saved floor matches Location & view and replaces the previous exact height with the estimate

#### Scenario: Keep a custom height

- **WHEN** an observer cancels or confirms the original floor
- **THEN** the previous exact height and floor remain unchanged

#### Scenario: Invalid floor

- **WHEN** the floor is missing, fractional or outside the range
- **THEN** the observer cannot confirm an invalid value

### Requirement: Editable observer position

The viewer SHALL let an observer change the first point before saving.

#### Scenario: Choose another point

- **WHEN** the observer selects Move pin after either step
- **THEN** the next map tap sets the location, a second tap sets direction, and floor and zoom remain unchanged

#### Scenario: Fine adjustment

- **WHEN** the observer drags the location pin with a selected direction
- **THEN** the pin and sector move together without changing the bearing or saved location
