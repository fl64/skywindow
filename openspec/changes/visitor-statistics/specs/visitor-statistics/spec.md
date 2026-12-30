## ADDED Requirements

### Requirement: Public viewer visits

Skywindow SHALL report one page view per GitHub Pages viewer load without reading saved settings or sending observer data.

#### Scenario: External referral

- **WHEN** a visitor opens the viewer from an external HTTPS link with a query and fragment
- **THEN** the request includes the fixed viewer path and referring origin only, without URL parameters or fragments

#### Scenario: No source

- **WHEN** the browser supplies no referrer or the visitor returns from Sources
- **THEN** the page view has no external referrer

#### Scenario: Local or unrelated page

- **WHEN** the host or path differs from the public viewer
- **THEN** the viewer sends no analytics request

#### Scenario: Lost response

- **WHEN** the analytics request stalls or fails
- **THEN** the viewer remains usable and does not retry

### Requirement: Private report access

Sources SHALL link to the private GoatCounter dashboard.

#### Scenario: Keyboard navigation

- **WHEN** a visitor tabs forward from Project on GitHub
- **THEN** focus moves to Statistics and the link grants no public report access
