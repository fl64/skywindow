## ADDED Requirements

### Requirement: Full sky orbits

Full sky SHALL display valid satellites below the horizon while preserving illumination filters and physical pass predictions.

#### Scenario: Full sky orbits

- **WHEN** the observer switches modes while a frame is pending
- **THEN** the viewer discards the obsolete frame

## MODIFIED Requirements

### Requirement: Local passes

The app SHALL restrict objects to the upper hemisphere outside Full sky and offer an Earth shadow filter and a two-minute path.

#### Scenario: Shadow filter

- **WHEN** the user enables the illuminated-only option
- **THEN** objects in the modelled shadow disappear without a claim of naked-eye visibility
