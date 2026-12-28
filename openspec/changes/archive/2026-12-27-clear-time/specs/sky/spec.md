## ADDED Requirements

### Requirement: Search visibility

Search SHALL distinguish objects in the frame, objects outside the frame, obstructions and hidden layers at the indicated simulation time. It SHALL keep exact matches even below the horizon.

#### Scenario: Suggestions

- **WHEN** the observer opens search without a query
- **THEN** available suggestions precede hidden suggestions

#### Scenario: Hidden target

- **WHEN** a star or solar system body has a clear sample in the next 24 hours
- **THEN** the observer can pause the clock at that sample without overriding layer settings or drawing through the ground
