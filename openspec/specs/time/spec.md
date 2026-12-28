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

### Requirement: Calendar navigation

Time SHALL show sunrise, solar noon and sunset for the selected device date. Choosing a date SHALL pause the sky without resetting to LIVE after a day.

#### Scenario: Another year

- **WHEN** an observer selects 31 December and advances one day
- **THEN** the clock shows 1 January of the next year and stays paused

### Requirement: Dated night preview

The viewer SHALL show both dates, start and end times and playback duration before starting a night at 600 times normal speed. It SHALL preserve the sunrise limit on pause and resume.

#### Scenario: Before sunrise

- **WHEN** the current night began yesterday and the clock is live
- **THEN** the preview names yesterday's sunset and today's sunrise

#### Scenario: Explicit date

- **WHEN** the observer chooses a date
- **THEN** the preview starts at that date's sunset or explains why the night is unavailable

#### Scenario: Return to now

- **WHEN** the observer selects LIVE during the preview
- **THEN** playback ends and the clock follows the device again
