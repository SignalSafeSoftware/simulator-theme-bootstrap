# Development rules

## Shared simulator UI

Use one default PhoneMe UI across scenario and device hosts. simulator-react owns shared screens/primitives, simulator-device owns composition, and simulator-theme-bootstrap owns shared styling/tokens. Hosts supply data, callbacks, permissions and feature forms; do not create parallel skins or copy package screens. Preserve accessible states, custom slots, scenario actions and telemetry. Do not add re-exports or compatibility aliases. Verify packed artifacts in both DeliveryPlus and PhoneMe plus the device gallery before claiming parity. Local prerelease artifacts are not a published release.

Keep page banners flush to the screen edges and put insets on content only. Composer actions must have one explicit owner, independent of primary-menu state. Verify both scenario and device-app Home paths, selected-row contrast under custom appearance, and child-control clipping at 200% text; a non-overflowing outer shell can still clip its children.

SMS reply textareas are flush to the screen sides and the navigation below them; keep padding inside the textarea, not around its composer. In Call Details, related history rows are informational (no row button, focus target, or selected highlight); the main history list still navigates. The simulator mailbox omits PhoneMe's Imported email source; the separate Imports and backups archive remains available. SMS send restrictions stay accessible through the disabled action's description and title without adding footer prose.

Shared device pages use `simulator-app-page`, never a host's generic `screen-content` class. Put the header outside content wrappers and apply the shared content inset exactly once. Check the visible card/list edges, including nested Photos, Vault, mailbox and contact forms; measuring only the outer wrapper misses doubled margins. The gallery must exercise device-app routes as well as scenario routes. After replacing local package artifacts, restart its Vite dependency cache with `--force` before measuring. Compare header edges to the inner screen, excluding the bezel.

## Canonical input and presentation contracts

Follow docs/MIGRATION.md. Do not restore the synthetic template conversion, label-derived call kinds, old phone-shell CSS selectors, Bootstrap tone aliases, or old serialized field readers. Migrations belong in offline tooling, outside runtime code. Update package owner imports, both hosts, tests and theme together. Preserve distinct telemetry/navigation and editable-value/datasource behavior.

<!-- shared-sonar-policy:start -->

## Required Sonar and dependency verification

Before completing package code, configuration or dependency changes, read and
follow the
[shared Sonar code and dependency audit](.codex/skills/sonar-code-audit/SKILL.md).
This is a required completion and merge check, even when CI and the quality
gate pass.

Use fresh evidence for the final revision and inspect code issues, security
hotspots and the separate dependency-risk inventory, including new advisories
against unchanged dependencies. Cover owned languages/manifests and
direct/transitive production/development dependencies. Reconcile repository and
provider inventories. Require zero unresolved actionable findings/risks and 100%
overall/new coverage for eligible owned authored executable code, including
scripts/examples and nested languages. Enforce raw uncovered counts and complete
inventories in CI; a runtime-only report or rounded badge is insufficient. Fix
all in-scope findings or record an evidence-backed, properly reviewed false-positive
or safe disposition; Accepted genuine risk remains incomplete. Explicitly report remaining
risks and unavailable verification. Preserve stronger existing gates and run the
owning package's required checks. A skill instruction or passing gate does not
establish that the actual findings were reviewed.

Enforce the shared OIDC publication policy in required CI and every eligible
publication path. Reject token fallbacks and unexpected/wildcard/obsolete trusted
publishers. Publishing requires a complete reviewed registry inventory no older
than seven days; recorded evidence is not a live registry query. Keep archived
and RuleAtlas repositories excluded and preserve stronger package requirements.
<!-- shared-sonar-policy:end -->

## Generated code

When preparing a commit, reviewing generated files or changing generation or artifact tracking, follow [Generated code hygiene](.codex/skills/generated-code-hygiene/SKILL.md).
