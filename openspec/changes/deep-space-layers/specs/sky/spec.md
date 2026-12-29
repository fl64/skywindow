## ADDED Requirements

### Requirement: Deep space symbols

The viewer SHALL project selected pulsars, magnetars, flat-spectrum radio quasars, supernova remnants and radio galaxies from catalog coordinates. It SHALL limit crowding and exclude positions below the horizon or behind buildings.

#### Scenario: Inspect a marker

- **WHEN** an observer points to a marker and selects it
- **THEN** a hint identifies the source and a card gives its coordinates and catalog link

#### Scenario: Delayed response

- **WHEN** a new catalog finishes loading after its layer was hidden
- **THEN** its markers remain absent from rendering and picking

#### Scenario: Clean sky

- **WHEN** Clean sky or the isolated planet host view is active
- **THEN** the viewer hides deep space markers without changing saved choices

### Requirement: Home footprint alignment

The home footprint inset SHALL align vertically with the observation controls when space permits.

#### Scenario: Wide screen

- **WHEN** the home outline is visible with room to the left of the controls
- **THEN** its observer dot is level with the center of the control bar

#### Scenario: Narrow screen

- **WHEN** the controls extend into the footprint area
- **THEN** the inset stays above the controls

### Requirement: Progressive first sky

The viewer SHALL defer sky catalog and orbit downloads while a new observer chooses a location. It SHALL show a loading state and project bundled bright stars without waiting for the extended catalog. The local server SHALL support compressed JSON.

#### Scenario: Slow extended catalog

- **WHEN** an observer opens the sky and extended data is still loading
- **THEN** the observer can see the bright sky and turn the camera before full search becomes available

#### Scenario: Full data arrives

- **WHEN** the extended catalog is ready
- **THEN** the full sky and search use the current camera and saved preferences
