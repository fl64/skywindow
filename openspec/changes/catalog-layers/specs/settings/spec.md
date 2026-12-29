## ADDED Requirements

### Requirement: Independent catalog layers

Quick settings and the full settings panel SHALL share independent switches for stars, galaxies, black holes and satellites. New layers SHALL default to off. Sky settings SHALL report catalog counts and snapshot dates or unavailable data.

#### Scenario: Restore layers

- **WHEN** an observer enables galaxies, disables stars and reloads the page
- **THEN** galaxies remain enabled and stars stay hidden without changing satellite or black hole preferences

#### Scenario: Ambient mode

- **WHEN** the observer switches to Ambient and back to Explore
- **THEN** catalog markers disappear in Ambient and return according to the saved switches
