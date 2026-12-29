## ADDED Requirements

### Requirement: Consistent viewer assets

The Docker web service SHALL serve fresh HTML on normal reload and reference styles, scripts, imported modules and the orbit worker under a common release path. The path SHALL change when any viewer asset changes. Catalog URLs SHALL remain independent of the release path.

#### Scenario: Cached earlier release

- **WHEN** a browser with cached unversioned scripts and styles reloads after deployment
- **THEN** the menu shows the current switches and small icons without clearing site data or changing saved preferences

#### Scenario: Updated dependency

- **WHEN** an imported module changes without a change to the entry script
- **THEN** the next build uses a different asset path for the entire viewer including the worker

#### Scenario: Unavailable release

- **WHEN** a client requests a release path that is absent from the image
- **THEN** the server does not substitute another version of that resource
