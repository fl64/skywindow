## ADDED Requirements

### Requirement: Search recovery

Search SHALL retain the query for the current session and offer a return from a result card. The card SHALL identify a disabled layer and allow an explicit change without overriding physical obstructions.

#### Scenario: Return to results

- **WHEN** the observer opens a result and chooses Back
- **THEN** the viewer restores the query and refreshes the results for the current sky

#### Scenario: Hidden stars

- **WHEN** the observer finds an unobstructed star with Stars disabled
- **THEN** the card offers to enable Stars and checks visibility again after activation
