## ADDED Requirements

### Requirement: Local ground data

The app SHALL load ground ways only on explicit request with rounded coordinates. It SHALL preserve saved buildings and height corrections.

#### Scenario: Offline reuse

- **WHEN** the observer reloads with saved streets and no network
- **THEN** the map layers remain available without a new request
