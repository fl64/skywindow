## ADDED Requirements

### Requirement: One action per sky tap

A tap on a selectable sky object SHALL open its card without activating a control or link in the new dialog. The next deliberate action SHALL work immediately.

#### Scenario: Tap over the future Track button

- **WHEN** the observer taps a visible star where Track will appear
- **THEN** the card stays open and tracking does not start

#### Scenario: Start tracking deliberately

- **WHEN** the observer taps Track in the open card
- **THEN** the card closes and the viewer tracks the selected object

#### Scenario: Consumed gestures

- **WHEN** the observer drags the sky, cancels a gesture or taps the sky to close settings
- **THEN** that gesture does not open a card
