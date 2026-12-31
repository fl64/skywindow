## ADDED Requirements

### Requirement: Viewer language

The viewer SHALL offer English and Russian in Settings and apply one language to controls, accessible labels, hints, object cards and the local sources page.

#### Scenario: First visit

- **WHEN** no valid language is saved
- **THEN** a Russian browser locale selects Russian and other locales select English

#### Scenario: Switch during observation

- **WHEN** the observer switches languages
- **THEN** the viewer updates without navigation or changes to the camera, tracking, layer choices or height corrections
- **AND** the preference survives a reload if storage is available

#### Scenario: Storage unavailable

- **WHEN** the browser blocks storage
- **THEN** switching still works for the open viewer and its links to local sources

### Requirement: Constellation names

The viewer SHALL use localized constellation names on the sky, in search results and on object cards without changing catalog identities.

#### Scenario: Find a constellation

- **WHEN** the observer searches for Orion, Ori or Орион
- **THEN** the same constellation is available in both languages and its Russian name is Орион
