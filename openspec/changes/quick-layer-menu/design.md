## Context

The existing panel moves the same labels between two views. A separate copy of each switch could disagree with the full menu. A single longer list would push more actions below the fold.

## Decisions

Keep the two views and seven full sections. Put All settings in the sticky header instead of the visible panel title. Keep an accessible name, a fixed area for map status and the close button. Place the map disclosure before the map switches.

Move existing labels into ordered slots. Use separate buttons for details, outside the labels. Open the corresponding section and focus a visible target. For a disabled group, focus the layer control instead. Return to the originating button and scroll position. A fresh open starts at the top of Quick settings.

Show Ambient and zoom guidance without overriding layer choices. Do not fetch maps when opening details. Do not store navigation state, send new data or add work to the render loop.

## Risks

Short displays require scrolling. Keep header actions available and controls large. Exercise keyboard focus, touch, failed map requests, disabled groups and repeated navigation. Check that the clock still opens Time directly.
