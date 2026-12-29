## Context

The viewer picks visible objects in the canvas. Track updates the camera at simulation time. The orbit worker computes catalog frames. The ordinary satellite path covers only the next two minutes.

## Decisions

Use HIP, body or NORAD identity, not a projected point. Use elapsed real time for dwell and fades. Use simulation time and the device zone for ticks. Track wins over hover. Touch needs no new gesture.

Reuse the single-target calculations from the clear-direction search and the worker's orbit propagator. Do not compute a full chart for each sample. Cache a bounded arc in horizontal coordinates. Use projected motion to choose tick spacing. Reproject on camera motion. Interpolate visually between samples, not across gaps. This is apparent motion, not a guarantee of visibility. Draw inside the horizon clip before the opaque city. Reject colliding captions.

No network requests, observer data transfers or saved fields are added.

## Edge cases and verification

- Support: discard late paths after target, observer, orbit revision, zoom or clock changes. Test delayed delivery.
- Support: replace only the focused satellite path. Check both path preferences.
- Support: cancel at 499 ms and restart dwell on a different identity. Test with a paused clock.
- Support: update the past/future boundary during playback. Do not extend expired predictions.
- Support: hide paths and cancel pending hover in Clean sky. Restore active Track on return.
- Preserve: tap opens a card. A separate Track action follows the object. Drag stops tracking.
- Preserve: missing orbit data does not disable stellar inspection.
- Exclude: constellation centers, other catalog layers and changes to hit radii.

Compare the same camera sweep and resolution before and after the change.

## Hint placement

Test the projected segments and time marks against the full hint. Prefer the previous clear side during the same hover. Reserve the destination for label layout. Move only on a side change and respect reduced motion. On a constrained screen keep the text on screen and minimize overlap. Reset placement on a new target.

Retain the selected identity after dwell while the pointer is stationary. Hide the hint when the object leaves the hit area. Release on pointer movement away from the target, exit, inspection or Clean sky. Track keeps priority.

## Moving name

Use the visible marker from the current frame. Reserve its name before placing time labels. Reuse an existing Science name. Hide the name behind roofs and outside the view. Fade the hint on drift and release the name with the arc on pointer motion. Clean sky clears both. Track and touch behavior stay unchanged.
