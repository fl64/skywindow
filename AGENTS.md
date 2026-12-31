# Skywindow project rules

Skywindow shows the sky above the observer's surroundings. The main experience is quiet observation. Scientific inspection is optional.

## Language and scope

- Use English for project files, code comments, specifications and commit messages. Keep English as the source language for UI and reference text. Provide Russian translations for both. Respect the user's choice of conversation language.
- Use short, direct sentences in documentation. Use Simplified Technical English as a guide. Keep technical terms consistent.
- Preserve proper names from external maps, original licenses, data credits and upstream identifiers. Do not invent missing data.
- Read the relevant code, specifications and tests before changes. Keep commits small. Do not publish without permission.

## Specifications

- Read `openspec/config.yaml` and the relevant `openspec/specs/<capability>/spec.md` files.
- For a change in behavior, create an OpenSpec change with a proposal, design, tasks and testable scenarios before implementation.
- Keep current requirements separate from proposals and ideas. Validate changes with `openspec validate --all --strict`.
- Verify the implementation before you complete tasks or archive a change. Check the resulting specifications after the archive.

## Design

- Use astronomical data for positions. Keep visual approximations separate from the astronomical model. Do not add fictional celestial objects.
- Let users disable effects that change visibility. Avoid abrupt transitions. Keep the sky more prominent than the controls.
- Keep the app static. Run calculations in the browser. Do not upload exact observer coordinates or include user data in the repository.
- Request building data only after explicit user action. Do not fetch data on camera movement. Preserve settings, local height corrections and cached data.
- Measure performance before and after changes to the render loop. Compare the same camera movement, resolution and scene.

## Verification

- Follow the checks in `README.md`. Run `node --test tests/*.test.mjs` when tests exist. Run `node --check` on each changed JavaScript module.
- Test UI changes in a browser at desktop and mobile widths. Check keyboard navigation, saved state and unavailable data sources.
- Check the Docker build and local HTTP response before deployment. Review the staged diff and verify that no credentials or private coordinates are present.
