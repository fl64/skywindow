## ADDED Requirements

### Requirement: Black hole display preferences

Sky settings SHALL save mass scaling and adaptive visibility (on by default), candidate visibility and mass labels (off by default), and a minimum mass (no minimum by default). Ambient SHALL suppress markers without erasing preferences.

#### Scenario: Explicit minimum

- **WHEN** a positive minimum is active even at 5°
- **THEN** objects below the minimum or with no measured mass stay hidden and search explains the filter

#### Scenario: Optional candidates

- **WHEN** the observer enables candidates, disables adaptive visibility and reloads with no mass minimum
- **THEN** candidates remain eligible at all zoom levels independently of the star layer
