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
