## Decisions

Keep the last hover target for 180 ms of empty sky. Blend each figure from its current opacity over 150 ms in and 300 ms out. Bound the total dimming to 18 percent. Use real time even when the simulation is paused. Stop scheduling frames when transitions settle. Delay star hints for 120 ms independently of picking.

## Risks

Cancel stale highlights on dismissal or mode changes. Respect reduced motion. Verify the same pointer path before and after the change. There are no new preferences or network requests.
