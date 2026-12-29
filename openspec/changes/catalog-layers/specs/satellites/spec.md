## MODIFIED Requirements

### Requirement: Local startup

The Compose deployment SHALL start the web server and orbit updater independently. Only the satellite file SHALL use the persistent orbit cache. Other catalog updates SHALL use separate storage.

#### Scenario: Empty cache

- **WHEN** no runtime orbit file exists
- **THEN** the web server serves the bundled orbit file without waiting for the network

#### Scenario: Existing cache

- **WHEN** a previous satellite file exists
- **THEN** the viewer can read it independently of the stellar and deep sky catalogs
