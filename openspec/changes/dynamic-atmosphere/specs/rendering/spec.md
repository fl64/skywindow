## ADDED Requirements

### Requirement: Ground plane

The ground SHALL share the observer height and projection with the building bases. Surface detail and contact shadows SHALL be visual effects, not map features.

#### Scenario: Elevated observer

- **WHEN** the observer looks down at a nearby building
- **THEN** its base meets a continuous ground surface and keeps its contact shadow during a pan

### Requirement: Decorative light

The app SHALL keep simulated window lights off by default and identify them as decorative. Lights SHALL follow wall geometry and fade in daylight.

#### Scenario: Opaque roofs

- **WHEN** another roof occludes a window
- **THEN** the light does not appear through the roof
