## ADDED Requirements

### Requirement: Shared Sky

The viewer SHALL compare two sites locally at simulation time. It SHALL expose only a rounded location in the code and SHALL NOT store the received code.

#### Scenario: Exchange codes

- **WHEN** an observer opens the heart and copies their code
- **THEN** the panel explains its precision and the other observer can paste it without a server

#### Scenario: Our star

- **WHEN** a valid code has a suitable star
- **THEN** the camera turns to the brightest eligible star at least 10 degrees above both horizons and clear of known local roofs
- **AND** the viewer shows approximate distance and remaining time above both horizons
- **AND** the menu remains interactive during the flight

#### Scenario: Our sky

- **WHEN** the observer switches to Our sky
- **THEN** shared stars have warm highlights and local-only stars dim as the observer pans
- **AND** the highlights remain visible even if all stars in the frame are shared

#### Scenario: Recovery

- **WHEN** a code is invalid or no star qualifies
- **THEN** the viewer explains the problem without moving the camera

#### Scenario: Return

- **WHEN** the observer leaves Shared Sky
- **THEN** the original view returns and the received location is discarded

#### Scenario: Update on GitHub Pages

- **WHEN** a returning observer reloads with previous scripts in the browser cache
- **THEN** the heart opens Shared Sky when search becomes ready and saved settings remain available
