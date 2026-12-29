## Context

Changing response headers alone cannot invalidate fresh copies of the old CSS and JavaScript. A query on the entry script does not propagate to relative module imports or the orbit worker.

## Decisions

Hash the HTML and the complete CSS, JS and vendor trees during the image build. Reference all three trees under one release directory in the generated HTML. Preserve their relative layout for imports, worker URLs and CSS resources. Serve the HTML without storage or conditional reuse. Cache only versioned assets as immutable. Unknown versions must not resolve to a different release.

Keep data URLs separate for independent updates. No new location requests, preference migrations, runtime build dependencies or rendering work.

## Limits

An old tab still runs its loaded code. Navigation during a container replacement can fail; retry with a normal reload. A previous server may already have cached HTML outside the control of the new server. Test a warm browser on the same origin and verify ordinary reloads.
