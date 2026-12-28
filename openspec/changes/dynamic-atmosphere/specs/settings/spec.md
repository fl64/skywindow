## ADDED Requirements

### Requirement: Information controls

The app SHALL let observers hide information globally or separately for buildings, celestial objects and satellites. Changes to group visibility SHALL preserve individual fields and object visibility.

#### Scenario: Restore building labels

- **WHEN** an observer selects addresses and distances, hides building information and restores it
- **THEN** the app shows the previously selected fields without enabling floor counts or disabling the buildings

#### Scenario: Global override

- **WHEN** the observer disables all information
- **THEN** the scene retains objects but hides labels and hover cards without clearing group preferences
