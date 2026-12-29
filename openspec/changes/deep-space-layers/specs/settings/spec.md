## ADDED Requirements

### Requirement: Deep Space group

Layers SHALL group galaxies, available black holes and five new optional catalogs under a single switch. The viewer SHALL load the new catalogs independently only when enabled.

#### Scenario: Restore a selection

- **WHEN** the observer switches off Deep Space, reloads and switches it on
- **THEN** the previously selected categories return

#### Scenario: Catalog failure

- **WHEN** one catalog fails
- **THEN** its row reports the failure and other layers remain usable

### Requirement: Credits access

Settings SHALL provide a book icon distinct from Science.

#### Scenario: Read credits

- **WHEN** the observer opens About Skywindow
- **THEN** the page identifies the author and links to the project and data providers

### Requirement: Layer control placement

The observation bar SHALL put Layers directly between Discover and LIVE.

#### Scenario: Compact controls

- **WHEN** a user opens the viewer at a width of 320 CSS pixels
- **THEN** Layers stays next to Discover and the time controls without horizontal overflow
