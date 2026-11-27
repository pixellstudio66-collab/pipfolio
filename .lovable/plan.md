## Goal

Give Pipfolio a clean premium white theme inspired by the quiet, crisp visual language visible on Liquid Journal, with widgets that feel integrated into the white canvas rather than like dark floating cards.

## What will change

- Refine the shared light-theme colors and liquid-glass materials: soft white surfaces, fine violet-tinted edges, restrained depth, readable dark typography, and Pipfolio purple accents.
- Carry the same surface treatment through the main dashboard, journal, analytics, profile, trade-entry and other existing pages, including legacy Pipfolio pages that currently force dark colors.
- Keep existing data, interactions, and the dark theme; this is a visual refinement, not a feature or data rewrite.
- Keep motion lightweight and avoid heavy blur so the new look stays smooth.

## Technical details

- Prefer semantic theme tokens and shared page/card styles; make only focused component changes where fixed dark styling blocks the light theme.
- Scope light styling to the plain light mode so dark mode and selected background themes remain intact.
- The supplied reference link currently opens a sign-in screen, so the treatment will follow its visible clean white typography and spacing rather than copying inaccessible journal screens.
- Verify the dashboard and representative journal/analytics pages at desktop and mobile sizes.
