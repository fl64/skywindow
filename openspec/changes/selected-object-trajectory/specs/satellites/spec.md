## ADDED Requirements

### Requirement: Selected orbit prediction

The viewer SHALL sample one selected satellite in the worker within the orbit validity window. The selected arc SHALL replace its ordinary path without changing path preferences.

#### Scenario: Fast pass

- **WHEN** the observer tracks a fast satellite with ordinary paths enabled or disabled
- **THEN** one selected path appears with shorter intervals based on screen speed
- **AND** other satellites keep their configured behavior

#### Scenario: Late result

- **WHEN** the target, scale, site, simulation clock setting or orbit catalog changes before a prediction arrives
- **THEN** the old result cannot replace the new selection

#### Scenario: Invalid sample

- **WHEN** the predicted instant is 72 hours or more from the orbit epoch
- **THEN** no segment extends to that sample
