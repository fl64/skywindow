## ADDED Requirements

### Requirement: Solar navigation

The clock SHALL offer sunset, sunrise and automatic playback from sunset to sunrise.

#### Scenario: Night ends

- **WHEN** playback reaches sunrise
- **THEN** the clock pauses at sunrise

#### Scenario: Polar day

- **WHEN** there is no sunset within a day
- **THEN** the night action is unavailable
