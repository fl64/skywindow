## ADDED Requirements

### Requirement: Temporary trajectory

The viewer SHALL keep the existing hint and card actions. It SHALL show at most one trajectory without extra controls. Track SHALL take priority over hover.

#### Scenario: Brief hover or switch

- **WHEN** a pointer leaves a target before 500 ms
- **THEN** only the usual hint was available and another target requires a new dwell

#### Scenario: Leave a visible path

- **WHEN** the pointer leaves after the arc appears
- **THEN** the arc fades out unless Track retains it

#### Scenario: Touch inspection

- **WHEN** the observer taps an object
- **THEN** the card opens without a hover trajectory
- **AND** a separate Track action shows the trajectory

#### Scenario: Clean sky

- **WHEN** the observer enables Clean sky during Track
- **THEN** no trajectory or time marks remain
- **AND** restoring overlays restores the tracked path without changing saved preferences

### Requirement: Readable trajectory near a hint

The viewer SHALL keep the full hint inside the viewport and avoid covering the selected trajectory and time labels when space permits.

#### Scenario: An arc crosses the initial hint

- **WHEN** a trajectory appears under the hint for HIP 33018
- **THEN** the hint moves smoothly to a clear position and time labels avoid its destination
- **AND** small pointer movements on the same star preserve that position

#### Scenario: Clear initial position

- **WHEN** the trajectory and labels fit beside the original hint
- **THEN** the hint stays in place

#### Scenario: The object moves away from a stationary pointer

- **WHEN** a hover trajectory is visible and the object moves out of the hit area during playback
- **THEN** the trajectory continues to follow the same object without moving the camera
- **AND** moving the pointer resumes normal hit testing and leaving the sky releases the trajectory

### Requirement: Name after hover

The viewer SHALL fade the hint and show a small translucent name above the moving object while the pointer remains still. It SHALL avoid duplicate names and overlapping time labels.

#### Scenario: A visible object drifts away

- **WHEN** a selected object moves beyond the pointer during playback
- **THEN** its name follows the visible marker without a panel or camera movement
- **AND** an existing Science name is sufficient

#### Scenario: Release or obstruction

- **WHEN** the pointer moves away
- **THEN** the name fades with the trajectory
- **AND** no temporary name appears for a hidden marker, in Clean sky or during Track
