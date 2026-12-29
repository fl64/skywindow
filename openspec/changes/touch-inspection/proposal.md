## Why

A tap can open an object card at pointer release and activate Track with the click from the same gesture. The result depends on the position of the new dialog.

## What Changes

Open the card once per tap. Require a separate action for dialog controls. Keep mouse selection, touch target size and camera movement unchanged.

## Capabilities

### Modified Capabilities
- `sky`: Separate touch inspection from actions in the resulting dialog.

## Impact

Only the viewer input handlers and browser tests change. No catalog, storage or network changes are required.
