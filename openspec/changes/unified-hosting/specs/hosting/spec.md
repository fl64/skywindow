## ADDED Requirements

### Requirement: Shared source

Both installations SHALL run the same source with separate policies for provider access.

#### Scenario: Clean installation

- **WHEN** an observer starts Docker without optional data
- **THEN** the browser shows stars and planets before any background update completes

#### Scenario: Static site

- **WHEN** an observer opens Pages
- **THEN** the viewer uses bundled catalogs and requests external orbits only after opt-in

#### Scenario: Local data

- **WHEN** optional local data is present
- **THEN** the viewer uses it without adding it to the published repository

#### Scenario: First update

- **WHEN** an observer starts Compose with empty volumes on a network that permits HTTPS over a 1280-byte bridge
- **THEN** the update services can populate both volumes without host networking and the web port stays on loopback
