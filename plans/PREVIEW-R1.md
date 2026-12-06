# PR22 source review repair R1/2

Baseline: `521dddc9893e9879455196fcd4780130726fd687`. Both independent axes
returned REVISE. These findings remain subject to their original reviewers;
implementation and green CI do not close them. Earlier CI convergence was not a
source review round. The baseline's two 17/17 CI runs and four permanent evidence
gaps remain in PREVIEW-LEDGER/PREVIEW-AC and the private evidence index.

Scope is limited to P2-S1, P2-SP1 and P2-SP2 and their regression evidence.
No business schema, historical migration, authorization semantics, public route,
framework, deployment or resource-budget change. Existing case IDs/titles and
assertions remain; the 69-case denominator and five additional strict cases are
reported separately.

1. S1: journal actual candidate launch/probe failures before rollback/cleanup,
   including failure time and immutable Build/source/artifact/container identity.
   Retain failed payloads for seven days from failure, including a late runtime
   exit of an old Build. Current/previous/pending/live references always protect
   payloads. Original raw logs/failures and unknown identities remain protected.
   Verify real running owned candidate rejection, rollback, another refresh,
   under-seven-day GC and expired unreferenced collection; verify late exit time.
2. SP1: the existing stocktasks case retains API denial, ownership, read-only and
   stale-version checks, and uses a different finite administrator's real role
   matrix UI to grant Alice `stocktasks.activate`. Assert the key is discoverable,
   preview/apply is real, and Alice's refreshed browser request returns 200.
3. SP2: classify the actual fresh unknown-status injection case as
   `fault-injected-live` in the post-run report. Preserve backend CRUD and injected
   unknown value assertions; verify actual title/project inputs and mock/live/
   strict classification separately.

Permission matrix: operator's explicit offline fixture plan may extend only the
declared module delegation ceiling. A distinct administrator edits Alice's
business role within that ceiling through existing HTTP/UI authorization. Alice
has no command grant before apply; reader never obtains mutation permission.
Preview failure metadata is filesystem control evidence, never app authority.
Schema impact: none; fixture accounts/profiles are disposable explicit plans.

Verification: `node --test scripts/preview.test.mjs`; real owned-artifact
retention integration under preview-manager CI; actual downstream/module delivery
and fresh runtime reports; final new-head complete 17-job CI. Targeted dirty
attempts are indexed separately from the final commit/SourceHash/Build/artifact.
Private R1 evidence records original reproduction, red/green results, source,
attempts and cleanup; it never overwrites baseline evidence. No private credentials
are committed. Dynamic 5GiB persistent/8GiB externally capped tmpfs guards remain.

Targeted R1 record (before final source freeze): original fixed-521 GC dry-run and
collection reproduced immediate candidate source/release deletion; actual fresh
test title plus its real route injection reproduced `networkMode: live`.
Private evidence: `review-r1/baseline-red.json` and `baseline-repro.mjs` under the
task state root. SP1's original API-only path is the source-level counterexample,
not an invented failing browser result.

`review-r1/retention-attempt3/index.json` records the real controlled lifecycle:
running stale-identity candidate, probe rejection, rollback, subsequent refresh,
retention, expiry, and late real Docker exit. Product artifact is explicitly the
unchanged 521 Build `4bb8aadc-9446-4d05-994a-ddfc86f48660`; controller SourceHash is
recorded separately as dirty R1. This is targeted adapter evidence, never final
head acceptance. Attempts 1/2 failed clean-source/main-checkout guards before
allocation and are retained. Manager unit attempts 1/2 pass 32/32, including
actual fresh title/config/report classification and every reference kind. The
forward-clock expiry control changes neither original failure timestamp nor raw
logs. New-head delivery must still execute the real administrator browser path
and produce the actual fresh post-run classification. Final tuple, CI results,
download/decryption verification and review handoff are recorded externally in
`review-r1/final-index.json` and the cumulative Draft PR body to avoid evidence-only
commits changing the implementation SourceHash. Findings await original reviewers.
