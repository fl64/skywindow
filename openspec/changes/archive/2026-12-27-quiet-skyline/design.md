## Context

A crowded Science view draws paths even when the observer is inspecting a single object. Narrow curbs disappear in a low-resolution texture.

## Goals / Non-Goals

Keep markers selectable without changing orbital filters or sharing location data. Use only mapped roads.

## Decisions

Default existing and new profiles to focus-only details. Use the existing tooltip for hover. Project a past position into the current camera to avoid trails from camera movement. Draw nearby street edges below walls and contact shadows.

## Risks / Trade-offs

Check focus changes while paused, tracking priority, Ambient overrides, hidden roads and saved fields after reload.

Keep the stop control outside the idle toolbar. Prefer previously visible address labels over new candidates while the camera moves. Drop occluded anchors immediately. Do not change saved fields.

Use one bottom dock with a two-row layout on narrow screens. Keep tracking feedback above the controls. Reuse the existing controls and shortcuts. No additional storage or network requests.
