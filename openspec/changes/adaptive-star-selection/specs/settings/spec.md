## ADDED Requirements

### Requirement: Zoom-dependent star inspection

By default, Explore and Science SHALL apply the same apparent magnitude limit to mouse hover and clicks without changing star rendering. The mouse radius SHALL be six CSS pixels. Within two CSS pixels any visible star SHALL be eligible. Beyond two pixels the limit SHALL increase continuously from magnitude 5 at 90° or wider through 6 at 60°, 8 at 30° and 10 at 15°. At 5° or closer all visible stars SHALL be eligible.

#### Scenario: Wide view

- **WHEN** a star of magnitude 7 is three CSS pixels away at 90° and a star of magnitude 5 is six CSS pixels away
- **THEN** the hint and click identify the brighter star

#### Scenario: Direct hit

- **WHEN** a magnitude 12 star is two CSS pixels from the mouse at 90° and no object is closer or equally close
- **THEN** hover and click identify that star without adding a persistent label

#### Scenario: Zoom out

- **WHEN** the field of view changes from 30° to 60° with only a magnitude 7 star four CSS pixels from the pointer
- **THEN** the star remains drawn but its hint and ring disappear

#### Scenario: Other inputs and targets

- **WHEN** the observer taps a visible star or points at a planet or satellite
- **THEN** the zoom limit does not restrict selection

#### Scenario: Empty space in Science

- **WHEN** the closest visible star is ten CSS pixels away and no other object is near the pointer
- **THEN** a mouse hover or click does not select it in either mode, but a tap can select it

#### Scenario: Equal distances

- **WHEN** two eligible stars are equally close to the pointer
- **THEN** the brighter star wins regardless of catalog order

### Requirement: Adaptive selection preference

Star settings SHALL offer Adaptive selection, enabled by default. Switching it off SHALL allow mouse selection of every drawn star at any zoom without expanding the six CSS pixel mouse radius or overriding other filters.

#### Scenario: Remember the selection preference

- **WHEN** the observer switches off Adaptive selection in Science and reloads in Explore
- **THEN** the brightness limit for mouse selection remains off and the saved catalog settings remain unchanged

### Requirement: Science star information

Science SHALL show available stellar identifiers and spectral data on hover. It SHALL prioritize brighter stars for labels, admit fainter labels on zoom and respect the selected label fields. The label budget SHALL remain bounded even when Adaptive selection is off.

#### Scenario: Crowded Science field

- **WHEN** names and magnitudes are enabled in a field with bright named stars and faint HIP numbers
- **THEN** Science SHALL space HIP labels farther apart, show bright names larger and stronger, dim magnitude suffixes and show a full contrast title on hover

#### Scenario: Zoom into a faint field

- **WHEN** the observer zooms in until an isolated star with a catalog designation passes the label threshold
- **THEN** Science can show its designation if star names are enabled, but Explore does not draw a persistent label
