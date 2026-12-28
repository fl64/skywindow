# Observer Specification

## Purpose

Connect the camera to the location and viewing direction of a real window.

## Requirements

### Requirement: Map selection

The app SHALL use the first map point as the observer and the second as the direction of view.

#### Scenario: North crossing

- **WHEN** the observer selects a landmark due north
- **THEN** the displayed bearing is 0 degrees

### Requirement: Home view

The home action SHALL restore the confirmed direction, field of view and tilt without changing time or layers.

#### Scenario: Return after exploration

- **WHEN** the observer rotates the camera, pauses time and selects home
- **THEN** the original frame returns and time stays paused

### Requirement: Window geometry

The app SHALL limit the initial upper edge to 35 degrees in window mode and allow manual vertical movement.

#### Scenario: Look below the skyline

- **WHEN** the observer drags the sky upward
- **THEN** the camera tilts down without changing the observation point

### Requirement: Animated return

Home SHALL interpolate the effective bearing, tilt and zoom along the shortest angular route. It SHALL respect reduced motion and permit manual interruption.

#### Scenario: North crossing

- **WHEN** the observer returns from 355 degrees to 5 degrees
- **THEN** the camera moves through north without changing time or layers

### Requirement: One zoom control

The map and viewer SHALL offer one zoom slider from Wider to Closer. The wheel SHALL start at the actual visible zoom.

#### Scenario: Zoom in

- **WHEN** the observer moves toward Closer
- **THEN** objects grow without an inactive range caused by a second limit

#### Scenario: Pan with a wheel

- **WHEN** the observer scrolls horizontally or holds Shift while scrolling vertically over the sky
- **THEN** the camera turns without changing zoom, tilt or time
