## ADDED Requirements

### Requirement: Plain horizon

The viewer SHALL show the shaded ground without decorative hills and SHALL omit the hills control.

#### Scenario: Previously enabled hills

- **WHEN** a saved observer with hills enabled opens a scene without mapped terrain
- **THEN** the shaded ground is visible without decorative ridges and other preferences are preserved

#### Scenario: Mapped ground

- **WHEN** streets or buildings load
- **THEN** they appear on the existing ground plane

## REMOVED Requirements

### Requirement: Decorative fallback
**Reason**: The viewer has no terrain model. Fictional ridges obscure the shaded ground.
**Migration**: Ignore the legacy landscape flag and preserve all other preferences.
