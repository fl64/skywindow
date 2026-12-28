## ADDED Requirements

### Requirement: Quiet satellite details

The viewer SHALL keep satellite markers selectable and hide persistent labels and paths by default unless the observer focuses a satellite. The observer SHALL be able to restore all enabled details.

#### Scenario: Focus in Science

- **WHEN** a user with paths enabled points to a satellite in a crowded Science view
- **THEN** only that path appears and other markers remain visible

#### Scenario: Restore details

- **WHEN** the observer switches back to all details
- **THEN** the selected label fields and path preference still apply

### Requirement: Motion tails

An optional short tail SHALL fade toward the previous predicted position. It SHALL not depend on the pan direction.

#### Scenario: Stationary object

- **WHEN** the previous position projects within one pixel of the current marker
- **THEN** the viewer draws no tail
