## 1. Specify

- [x] 1.1 Validate all specifications in strict mode and record a baseline camera sweep.

## 2. Implement

- [x] 2.1 Select a single target with real-time dwell, fade and Track priority.
- [x] 2.2 Sample local positions and reject obsolete orbit results.
- [x] 2.3 Render clipped strokes and adaptive time labels without duplicate paths.

## 3. Verify

- [x] 3.1 Run module checks and unit tests for timing, geometry, masks and stale results.
- [x] 3.2 Check 66 Aur, 75 Leo, the Moon and a fast satellite in a browser. Check pause, playback, zoom, switching, touch and Clean sky.
- [x] 3.3 Repeat the camera sweep and run regression checks.

## 4. Hint placement

- [x] 4.1 Verify the full hint clears the path and labels for HIP 33018, including small pointer movements and narrow screens.

- [x] 4.2 Check a moving target under a stationary pointer during accelerated playback and release it on mouse movement.

## 5. Moving name

- [x] 5.1 Verify the name follows the visible marker, avoids time labels and fades with the arc. Check Clean sky, Track and duplicate names.
