## ADDED Requirements

### Requirement: Discover stellar distances

The viewer SHALL offer one active stellar tour at a time and use only positive finite catalog distances.

#### Scenario: Light from a year

- **WHEN** an observer selects Around, Before or After a year
- **THEN** the viewer compares estimated light departure years at simulation time and visits the brightest clear match first

#### Scenario: Distance tours

- **WHEN** an observer chooses Cosmic Neighbours or Deep Time
- **THEN** the viewer highlights up to ten clear catalog stars in increasing or decreasing distance order

#### Scenario: Active filter

- **WHEN** a tour is active
- **THEN** matches use the tour color, other stars fade to gray and a visible control identifies the filter and offers Next star and exit

#### Scenario: No match

- **WHEN** no clear match exists
- **THEN** the viewer explains the result without replacing the current tour or moving the camera

#### Scenario: Return

- **WHEN** the observer switches tours or starts Shared Sky and then exits
- **THEN** only the latest mode is active and exit restores the original camera without saving the entered year

#### Scenario: Reopen Discover

- **WHEN** an observer reopens Discover during a tour
- **THEN** the dialog shows the active filter and a separate End tour action, and closing the dialog keeps the tour active
