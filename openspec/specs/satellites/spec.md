# Satellites Specification

## Purpose

Show predictions from orbital elements, not live telemetry.

## Requirements

### Requirement: Orbit validity

The app SHALL exclude records whose epoch differs from the selected time by 72 hours or more.

#### Scenario: Missing data

- **WHEN** the orbit file is unavailable on first use
- **THEN** the star map still works and the orbit panel reports the problem

### Requirement: Local passes

The app SHALL show only objects above the horizon and offer an Earth shadow filter and a two-minute path.

#### Scenario: Shadow filter

- **WHEN** the user enables the illuminated-only option
- **THEN** objects in the modelled shadow disappear without a claim of naked-eye visibility
