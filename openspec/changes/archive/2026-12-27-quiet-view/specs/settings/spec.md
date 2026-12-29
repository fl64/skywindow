## ADDED Requirements

### Requirement: Quiet inspection

Explore SHALL limit mouse selection to the vicinity of a visible object and clear hover hints when the controls fade.

#### Scenario: Idle pointer

- **WHEN** the controls fade with the pointer on a star
- **THEN** the description and selection ring disappear

#### Scenario: Small target

- **WHEN** a star is ten pixels from the pointer in Explore and no other object is closer
- **THEN** a mouse misses the star but a tap can select it

### Requirement: Return to observation

Settings SHALL keep the quick return action visible in the full menu and consume a click on the sky.

#### Scenario: Close over a star

- **WHEN** the observer clicks a star while settings are open
- **THEN** settings close without opening the object or stopping tracking
