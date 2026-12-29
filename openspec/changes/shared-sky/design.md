## Decisions

Round both sites to a 0.1 degree grid for the code and distance. Use a short versioned code with a typo check. Anyone with the code can recover the rounded location. Keep the second point in memory only. Use the actual local sky for rendering.

Compare star vectors with the two zenith vectors from Astronomy Engine. Use a dot product for visible stars and count catalog stars when opening the dialog. Choose the lowest magnitude at least 10 degrees up at both sites, subject to local visibility and known roofs. Estimate time above both geometric horizons at five minute steps. Do not promise naked-eye visibility.

Keep the camera snapshot separate from saved settings. Reuse the camera flight. Respect reduced motion. Cancel the introduction on navigation. Leave restores the snapshot. Reject invalid codes without moving. Allow an empty intersection.

Load missing surroundings only when the observer confirms the checked setup options. Reuse cached data on reload. Discard results from previous locations. Preserve opt-outs and height corrections. No map request follows a Shared Sky code.

Use warm accents on shared stars so the comparison remains visible in a field that both observers share. Keep planets unchanged.

Pages can reuse an older script for ten minutes. Version the entry URL and map changed imports to release URLs relative to the project root. Docker already isolates the module graph under a content hash.
