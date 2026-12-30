## ADDED Requirements

### Requirement: Compare saved windows

Shared Sky SHALL issue one code for all three views. The comparison SHALL use both saved Home views and both geometric horizons at the same simulation time. It SHALL show the brightest match and count, and explain its limits.

#### Scenario: Exchange and privacy

- **WHEN** an observer opens the exchange form
- **THEN** the code represents the site rounded to 0.1 degrees and the saved viewing angles, without buildings, floor or exact coordinates
- **AND** the app explains the disclosure before copying and never persists a received code

#### Scenario: One exchange

- **WHEN** an observer enters a current code
- **THEN** Our star, Our sky and In both views are available without another exchange, even if the windows do not overlap
- **AND** older location-only codes still support Our star and Our sky

#### Scenario: Choose a shared view

- **WHEN** an observer submits a valid code or opens the heart after connecting
- **THEN** the dock panel lists the available modes with icons, explanations and radio buttons
- **AND** Done applies the chosen mode and closes the panel
- **AND** closing the panel or switching panels cancels pending searches without changing the active view

#### Scenario: Compact code

- **WHEN** an observer copies a code
- **THEN** the complete code has four groups of four characters and retains the original precision
- **AND** the viewer accepts previous W1 codes and explains that In both views compares the two saved Home frames

#### Scenario: Pan and resize

- **WHEN** the observer saves Home, pans, zooms or resizes
- **THEN** the saved comparison frame stays fixed until Home or the site changes

#### Scenario: No match

- **WHEN** no catalog star qualifies now
- **THEN** the app checks the next 24 hours at five-minute intervals, reports the first sampled match or none, and leaves the clock and camera unchanged

#### Scenario: Recovery

- **WHEN** the user cancels or changes an input during a search or submits an invalid code
- **THEN** no stale result changes the view and old sky codes remain usable

### Requirement: Focus on shared stars

The viewer SHALL highlight matching stars in gold and dim other stars in grey during a shared filter. It SHALL temporarily hide unrelated celestial layers.

#### Scenario: Inspect a shared view

- **WHEN** an observer points at a grey star or an empty part of the filtered sky
- **THEN** no hint appears for a grey star or a suppressed object
- **AND** only matching stars can receive labels, hints and sky selections

#### Scenario: Leave

- **WHEN** the observer leaves the comparison
- **THEN** the prior camera, layer settings and normal selection return
