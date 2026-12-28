# Rendering Specification

## Purpose

Keep pan and zoom responsive while preserving angular geometry.

## Requirements

### Requirement: Local rendering

The app SHALL reuse local data on camera movement and avoid projecting entire buildings outside the view.

#### Scenario: Pan across north

- **WHEN** a large building crosses the viewport boundary
- **THEN** its visible part remains present without a network request

### Requirement: Depth cues

The renderer SHALL reduce distant building and label contrast without making walls transparent.

#### Scenario: Hidden object

- **WHEN** a satellite passes behind a roof
- **THEN** its marker is not visible through the roof

### Requirement: Decorative fallback

Decorative hills SHALL appear only if enabled and no solid building is visible.

#### Scenario: City visible

- **WHEN** a building enters the frame
- **THEN** the decorative ridges disappear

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

### Requirement: Mapped surfaces

The renderer SHALL project roads, paths, parking, yards, green areas and water below buildings. Each layer SHALL have a switch. Decorative street lights SHALL be off by default and fade by day.

#### Scenario: Hide ground details

- **WHEN** the observer turns the ground group off and on
- **THEN** the selected layers return without moving the buildings or fetching data

### Requirement: Nearby streets

The viewer SHALL show the number of loaded road ways, draw nearby road edges below buildings and offer a downward view without changing Home.

#### Scenario: Road behind a wall

- **WHEN** an observer looks down at a street behind a wall
- **THEN** only the unobstructed sections appear
