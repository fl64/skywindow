## ADDED Requirements

### Requirement: Dock access to Science

The information button SHALL follow Layers and open the same label preferences available through Settings.

#### Scenario: Open and dismiss

- **WHEN** the observer opens the information menu and presses Escape
- **THEN** focus returns to its button without changing the display mode

#### Scenario: Set fields

- **WHEN** the observer enables Science and changes the label fields
- **THEN** the labels update and the selection persists after reload

### Requirement: Idle dock in Science

On devices with a mouse, the dock SHALL fade after 3.5 seconds of pointer inactivity in Science when no menu is open and the pointer is away from the lower edge. The header measurements SHALL remain visible.

#### Scenario: Reading a menu

- **WHEN** a dock menu remains open without pointer movement
- **THEN** the idle timer does not dismiss the menu or hide its trigger

#### Scenario: Return to the sky

- **WHEN** the menu closes and the inactivity interval elapses
- **THEN** the dock fades and returns on pointer movement or keyboard interaction

#### Scenario: Pointer near the dock

- **WHEN** the mouse rests near the bottom edge
- **THEN** the dock remains visible even after the inactivity interval

#### Scenario: Quiet clock

- **WHEN** the dock fades
- **THEN** a compact clock at the lower right shows simulation time and the current pause or speed indicator

#### Scenario: Touch inspection

- **WHEN** a touch-only user waits in Science and taps an object
- **THEN** the first tap opens its card and the dock stays accessible
