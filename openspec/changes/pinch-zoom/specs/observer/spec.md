## ADDED Requirements

### Requirement: Two-finger sky zoom

The sky SHALL scale around the midpoint of the initial touches within manual zoom limits.

#### Scenario: Release one finger

- **WHEN** an observer spreads two fingers and lifts one
- **THEN** the view stays closer without a jump or a selection

#### Scenario: Cancel

- **WHEN** the system interrupts a pinch
- **THEN** the next single touch can drag normally
