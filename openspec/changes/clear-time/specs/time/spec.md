## ADDED Requirements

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
