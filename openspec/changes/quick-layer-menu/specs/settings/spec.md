## ADDED Requirements

### Requirement: Quick layer navigation

Quick settings SHALL show sky style, then Stars, Sun, Moon and planets, Galaxies, Black holes and Satellites before Buildings and Roads. The header SHALL keep All settings, map status and Close accessible while scrolling.

#### Scenario: Short viewport

- **WHEN** an observer scrolls Quick settings at 320 by 568 or 844 by 390 CSS pixels
- **THEN** All settings and Close stay visible without horizontal scrolling

#### Scenario: Map privacy

- **WHEN** the observer reaches the surroundings group
- **THEN** the map data disclosure precedes the controls and a map error does not displace them

### Requirement: Direct layer details

Stars, Satellites, Buildings and Roads SHALL provide detail actions separate from their switches. Opening a detail SHALL NOT change layer choices or request map data. Returning to Quick settings SHALL restore focus and the previous scroll position.

#### Scenario: Star filter

- **WHEN** an observer opens Stars details with stars enabled
- **THEN** Sky and Star catalog & brightness open with the Full catalog control in view

#### Scenario: Disabled layer

- **WHEN** the observer opens satellite details with satellites off
- **THEN** Satellites opens with focus on its switch and dependent controls remain unavailable

#### Scenario: Return by keyboard

- **WHEN** an observer opens road details with the keyboard and activates Quick settings
- **THEN** focus returns to the road details action without enabling Roads

### Requirement: Explain visibility restrictions

The viewer SHALL explain why Ambient hides galaxy and black hole markers and how zoom affects inspection without clearing saved selections.

#### Scenario: Ambient markers

- **WHEN** an observer opens Quick settings in Ambient
- **THEN** the panel explains that Explore or Science shows the markers and keeps the selected layer values

#### Scenario: Explore inspection

- **WHEN** an observer opens star details in Explore
- **THEN** the panel explains that zoom changes which stars the mouse can select, not which stars the catalog draws
