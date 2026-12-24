---
version: 1
slug: "src-components-auth-signup-jsx"
primary_target: "src/Components/auth/signup.jsx"
related_targets: []
---

# Sign-in screen

Scope: the sign-in page (`src/Components/auth/signup.jsx`, route `/`). Visitor mode: **Operate**.
Audience: Structures Online staff only (trainees, employees, trainers, admins), signing in daily on desktop. Accounts come from admins; there is no self-registration on this page.
Constraints: stays inside the shipped app system (Inter, slate neutrals, indigo action, steel.study logo blue, 8/12px radii, light and dark themes). Keep login behaviour, errors, show-password toggle, theme menu and "Clear Cache & Cookies".

## Direction contract

THESIS: Signing in is stepping onto the job's framing plan. The screen refuses the dated split-screen marketing hero (gradient panel, greeting, feature bullets, Register CTA) and gives one task, one card.

OWN-WORLD: A full-bleed field in steel.study blue (#4371B8 deepening to #24477D; darker navy in dark theme), ruled by a framing-plan grid: dash-dot column lines, lettered and numbered grid bubbles, small column marks at intersections, all in white at low opacity. One white card (12px radius, deep soft shadow) carrying the app's own inputs and indigo primary button.

STORY: The visitor recognises their company (both logos), signs in with the username and password their admin gave them, and knows who to ask if it fails. Nothing to sell, nothing to register.

FIRST VIEWPORT: Blue field edge to edge; Structures Online wordmark top-left and theme menu top-right on the field; grid bubbles A–D across the top and 1–3 down the left; the sign-in card centred (420px) with both logos, "Sign in to steel.study", Username, Password with show toggle, full-width Sign in button, admin help line, quiet Clear Cache link. Bottom-left: "Structures Online · Structural Steel Design & Detailing"; bottom-right: "Quiz times are in IST". Primary action: the Sign in button inside the card.

FORM: Brand field, position 5 of 7 on the ranked list; seed:31b7dd7daa9ea394. Signature move: the framing-plan grid, which also answers the layout (the card sits in bay B–C, rows 1–3).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
