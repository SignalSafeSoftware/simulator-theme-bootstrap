# Dependency security

Maintainer: SignalSafeSoftware repository owners. Review this baseline monthly and
when workflows, package managers, default branches or publishing methods change.

## Protection baseline

- Dependabot alerts, dependency graph and automatic security updates are enabled.
- `.github/dependabot.yml` schedules version updates for the repository's owned
  manifests and workflows. Keep documented compatibility ignores; a major upgrade
  requires its normal coordinated migration.
- Every pull request runs `Dependency review`: GitHub dependency review (new high/critical vulnerabilities in runtime, development and unknown scopes).
- The default branch (`main`) uses the `Dependency protection`
  repository ruleset: pull requests, resolved conversations and required checks;
  deletion and force pushes are blocked. No routine bypass is configured.
- Independent review is required where the project's contribution instructions
  require it. The ruleset does not require an unavailable second maintainer's
  approval in this single-maintainer organization.

## Required check contexts

- `Checks (Node 19)`
- `Checks (Node 20)`
- `Checks (Node 21)`
- `Checks (Node 22)`
- `Checks (Node 23)`
- `Checks (Node 24)`
- `Dependency review`
- `Email layout (Chromium, Node 24)`
- `Smoke package (Node 19)`
- `Smoke package (Node 20)`
- `Smoke package (Node 21)`
- `Smoke package (Node 22)`
- `Smoke package (Node 23)`
- `Smoke package (Node 24)`
- `SonarCloud scan`

These names match GitHub Actions check contexts. After a workflow/job rename,
update the ruleset in repository Settings → Rules before relying on the new name.
Keep required workflows eligible for every pull request to the protected branch;
workflow-level path filters can otherwise leave required checks pending forever.

## Handling dependency updates

Inspect the release notes and dependency diff. Merge only after the required and
applicable checks pass. Major versions, peer/runtime changes and documented
compatibility exceptions require review and relevant integration verification;
no blanket Dependabot auto-merge is configured. Vulnerability alerts can exist
before a patch is available; enabling protection does not resolve that backlog.
Do not dismiss an alert merely to obtain a passing check.

## npm publishing

Publishing uses the configured GitHub Actions trusted publisher and short-lived
OIDC credentials. A successful tagged OIDC publication was verified during the
November 2026 migration. npm publishing jobs do not read `NPM_TOKEN` or
`NODE_AUTH_TOKEN` secrets. Keep registry-install credentials separate from
publishing and never restore a permanent publish token as a fallback.

## Complete dependency verification

The existing required `SonarCloud scan` context requires every existing package
matrix, the real Chromium email flow, and `Full dependency advisory audit` to
succeed. Failed or skipped prerequisites fail the scan explicitly. The audit uses
npm 11.21.2 with the complete root lock, all severity levels and development,
optional and peer scopes, including non-host platform entries. The repository
has one manifest/lock and no Python project or nested package. Existing GitHub
Dependency review policy and publication/fork boundaries remain unchanged.
A local npm result does not establish Sonar vulnerability, malicious-package or
license-risk status; final provider inventories remain required.

The scan now imports native JavaScript and shared Python verifier coverage,
validates the complete tracked executable-file inventory, passes the actual
checkout revision explicitly and requires paginated detailed dependency risks
including Accepted. All unavailable evidence fails the scan. The combined
`Complete package verification` job preserves every existing required context
and also gates the existing tag-only publisher. See
[package verification](../docs/quality-verification.md) for exact scope.

## Picomatch review evidence — 2026-12-13

The root lock selects Picomatch 4.0.7 through development Vite 8.3.8 and
tinyglobby/fdir. The active
[CVE-2026-138148](https://github.com/advisories/GHSA-xf29-59h2-f9gj)
has no identified released fix; the registry latest remains 4.0.7. npm currently
reports no advisories, which does not resolve this separate provider finding.
The normal installed theme artifact has no dependency on Picomatch. Tests build
trusted checked-in fixture files with Vite's programmatic production builder;
the browser fixture server is a separate Node HTTP server bound to 127.0.0.1
that serves only an in-memory CSS map, HTML fixture and built script. It does not
run Vite's development file-serving/fsDenyGlob path. Scenario content remains
browser data and never controls filesystem names, glob patterns or archive
extraction. Development scope alone is not a safe disposition; final independent
review and the authorized provider disposition remain required.
Re-review on a maintained patch, untrusted filesystem/archive input, a new Vite
dev server, changes to server exposure/serving paths or runtime dependencies.

The separate
[CVE-2026-112366](https://github.com/advisories/GHSA-fc5q-39xc-vjpf)
was withdrawn as not a security issue. Its FalsePositive review is separate from
the active advisory; preserve historical fixed risks and the existing license
policy.
