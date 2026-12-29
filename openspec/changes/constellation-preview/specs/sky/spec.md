## ADDED Requirements

### Requirement: Preview a star's constellation

The star dossier SHALL keep the star selected while the observer previews its constellation.

#### Scenario: Preview

- **WHEN** an observer points to, focuses or taps the constellation name with lines enabled
- **THEN** the viewer highlights the constellation without replacing the dossier or navigating the camera

#### Scenario: Hidden lines

- **WHEN** the observer opens a star with lines off or Clean sky active
- **THEN** the name stays readable without a preview control

#### Scenario: Search

- **WHEN** an observer returns from a star preview to Search
- **THEN** the original query remains and an explicit constellation search can open the separate dossier
