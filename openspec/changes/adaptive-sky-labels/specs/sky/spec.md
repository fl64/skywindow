## ADDED Requirements

### Requirement: Adaptive deep space captions

Science SHALL space galaxy, black hole, quasar, pulsar, magnetar, radio galaxy and supernova remnant captions farther apart at wide fields of view. Names and object types SHALL be independent choices.

#### Scenario: Zoom into a crowded field

- **WHEN** a user narrows the field while several neighboring objects stay on screen
- **THEN** additional names can appear as space permits without overlapping earlier labels

#### Scenario: Hide labels

- **WHEN** Science or sky information is off
- **THEN** deep space captions disappear and visible objects remain selectable

### Requirement: Catalog-aware fields

Science SHALL offer names, distance, apparent magnitude and angular extent where known. Optional fields SHALL include stellar spectrum, illuminated fraction, redshift, black hole mass and gamma-ray detection significance. The display SHALL distinguish detection significance from magnitude.

#### Scenario: Missing measurements

- **WHEN** a selected field has no value for an object
- **THEN** the viewer skips the field without substituting a zero or an inferred distance
