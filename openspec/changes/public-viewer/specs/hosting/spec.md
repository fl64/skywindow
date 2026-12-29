## ADDED Requirements

### Requirement: Static viewer

The public viewer SHALL work from a project subdirectory and SHALL use only the published catalogs.

#### Scenario: Start on a phone

- **WHEN** an observer selects two map points and opens the sky
- **THEN** the viewer loads local stars, constellation lines and galaxies without requesting excluded datasets

#### Scenario: Enter coordinates

- **WHEN** an observer submits valid or invalid numeric coordinates
- **THEN** the form processes the input locally without an address service

#### Scenario: Check sources

- **WHEN** the observer opens the source list
- **THEN** the viewer identifies included materials, their credits and licenses separately from other references

### Requirement: Place lookup

The viewer SHALL resolve city and street queries from one field. It SHALL keep coordinate input local and disclose the service before submission.

#### Scenario: City aliases

- **WHEN** the observer submits НьюЙорк, Нью-Йорк or New York
- **THEN** the first result identifies New York City in the United States without contacting a geocoder

#### Scenario: Street

- **WHEN** the observer submits a street name without an exact city match
- **THEN** the viewer offers Photon matches and keeps the saved observer unchanged until confirmation

#### Scenario: Interrupted request

- **WHEN** the query changes or the observer selects a map point
- **THEN** previous responses cannot replace the current results

#### Scenario: Service unavailable

- **WHEN** Photon fails
- **THEN** the viewer explains how to proceed and local city and coordinate search remain usable
