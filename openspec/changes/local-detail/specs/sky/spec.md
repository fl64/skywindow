## ADDED Requirements

### Requirement: Extended stars

The viewer SHALL include additional HYG stars with unique HIP identifiers and preserve all original records. An unavailable supplement SHALL leave the original sky usable.

#### Scenario: Magnitude selection

- **WHEN** an observer limits the catalog to magnitude 6
- **THEN** the additional fainter stars do not appear in the sky

### Requirement: Catalog colors

Star colors SHALL follow a continuous approximation based on B−V. The star card SHALL distinguish a missing index from zero.

#### Scenario: Unknown color

- **WHEN** a star has no color index
- **THEN** the viewer uses a neutral color and reports no index
