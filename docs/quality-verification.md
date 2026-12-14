# Package verification

The required `SonarCloud scan` check covers the actual checkout revision and
fails unless all runtime smoke matrices, normal packed-artifact smoke matrices,
the Chromium email layout integration and the full dependency advisory audit
succeed. `Complete package verification` also rejects skipped or unavailable
analysis. The existing tag-only publisher depends on this combined result.
No release is created by ordinary branch, pull-request or manual check runs.

`npm run test:coverage` requires 100% statements, lines, functions and branches
for every authored JavaScript implementation: `appearance.js` and the package
verification scripts. Node 22 and 24 run these native tests in CI. The shared
Python verifier has its own hash-pinned tooling environment, branch-coverage
suite and 100% threshold; its XML is imported alongside the JavaScript LCOV.
`sonar-coverage.json` reconciles these reports with tracked authored executable
files and the real Sonar source/test configuration before analysis.

`appearance.d.ts` contains declarations only. Stylesheets contain no executable
JavaScript or Python coverage counters; their behavior is verified by package
structure/token/contrast checks and the actual shared Device email layout in
Chromium. The fixture and browser test stay test inputs. CSS is not represented
as fabricated line/branch coverage or omitted from Sonar inspection.

The packed-artifact smoke matrices inspect the normal `npm pack` extraction,
including its appearance exports, declarations, CSS imports, tokens and contrast.
The CLI accepts only the checkout or `--packed`, which uses the workflow-owned
`RUNNER_TEMP/theme-package/package` directory. Package reads and the appearance
import require canonical regular files inside that root and reject symbolic
links; command arguments cannot select an arbitrary filesystem tree.
The browser integration also reads CSS from this normal archive, across 320/430
pixel widths, normal/200% text and approved/stress message contents. These checks
do not establish that a new version has been published or adopted by hosts.

After the configured scan, the shared verifier checks its successful task and
exact analysis ID, provider revision before/after collection, all active code
statuses including Accepted, raw overall/new uncovered lines and conditions,
hotspot review, overall/new dependency counts and the paginated unfiltered
dependency-risk inventory. Open, Confirmed and Accepted risks fail; unknown or
unavailable evidence also fails. Safe/Fixed historical records remain visible in
the report. The complete owning npm lock is independently audited at every
severity, including development, optional and peer scopes.

A tag must match the package version and the current Git default revision
before it can analyze the main branch or publish. Historical tags cannot
replace current main analysis. Publication triggers, version and OIDC permission
scope remain unchanged.

For final qualification, review the uploaded `sonar-verification` artifact and
all required checks for the current PR head, then obtain fresh evidence for the
actual merged default revision. A gate badge or a clean local advisory scan
alone does not prove complete findings, risk or coverage verification.
