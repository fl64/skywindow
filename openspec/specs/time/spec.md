# Time Specification

## Purpose

Control the simulation clock independently of the observer.

## Requirements

### Requirement: Time controls

The app SHALL allow pause and speeds of 1, 60, 600 and 3600 times real time.

#### Scenario: Change speed

- **WHEN** the observer changes speed during playback
- **THEN** time continues from the displayed instant rather than restarting

### Requirement: Live time

LIVE SHALL return to current device time. The offset slider SHALL support 12 hours in either direction.

#### Scenario: Resume

- **WHEN** the observer selects LIVE after a pause
- **THEN** the clock resumes at the current time without changing the camera

### Requirement: Solar navigation

The clock SHALL offer sunset, sunrise and automatic playback from sunset to sunrise.

#### Scenario: Night ends

- **WHEN** playback reaches sunrise
- **THEN** the clock pauses at sunrise

#### Scenario: Polar day

- **WHEN** there is no sunset within a day
- **THEN** the night action is unavailable
