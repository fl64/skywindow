## ADDED Requirements

### Requirement: Motion between orbit samples
The viewer SHALL advance satellite markers on existing redraws at normal speed using a bounded visual estimate. It SHALL retain the existing orbit sampling interval.

#### Scenario: Moving marker
- **WHEN** two recent samples contain the same visible satellite
- **THEN** its marker and selection position move together between worker responses

#### Scenario: Incompatible samples
- **WHEN** the observer changes time or location, pauses, or accelerates playback
- **THEN** no estimate from the previous context moves the marker

#### Scenario: Setting satellite
- **WHEN** the estimated position drops below the horizon
- **THEN** the marker is excluded from drawing and picking
