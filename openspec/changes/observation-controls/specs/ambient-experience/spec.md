## MODIFIED Requirements

### Requirement: Unobstructed observation

Clean sky SHALL suppress overlays, labels, trails and idle controls without changing the saved layer preferences or the underlying observation mode. It SHALL allow brief names and deliberate card selection.

#### Scenario: Inspect and return

- **WHEN** the observer restores overlays after inspecting an object
- **THEN** the previous mode and layer preferences take effect again

#### Scenario: Existing Ambient preference

- **WHEN** a saved profile uses Ambient
- **THEN** the viewer opens Explore with Clean sky active and keeps the original layers

#### Scenario: Deliberate selection

- **WHEN** an observer selects a visible star with hints disabled
- **THEN** its card opens without enabling hints
