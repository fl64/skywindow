## ADDED Requirements

### Requirement: Direct sky controls

The viewer SHALL group Home, search, LIVE, clock, Layers, Science, Settings and supported full screen in one bottom dock with accessible button names. Layers SHALL offer independent switches for stars, the solar system, constellation lines, Milky Way, galaxies, black holes, satellites and grid. Settings SHALL offer Clean sky. Switching presentation SHALL preserve time, camera and layer preferences.

#### Scenario: Explicit lines

- **WHEN** an observer enables permanent lines in Layers on a clean sky
- **THEN** overlays return and constellation lines appear in the same mode

#### Scenario: Dismiss choices

- **WHEN** an observer taps the sky while Layers is open
- **THEN** the list closes without opening a card or interrupting tracking

#### Scenario: Inspect a star

- **WHEN** an observer points to a star with hints enabled
- **THEN** Explore shows a short hint and Science adds available identifiers and measurements

#### Scenario: Several changes

- **WHEN** the observer switches off stars and switches on galaxies in Layers
- **THEN** the panel stays open and Sky objects shows the same values after reload

#### Scenario: Toggle Science

- **WHEN** the observer presses Science twice from Explore
- **THEN** the first press enables Science and the second returns to Explore

#### Scenario: Narrow controls

- **WHEN** the observer uses the dock at 320 CSS pixels wide
- **THEN** the time and icon buttons fit without horizontal scrolling
