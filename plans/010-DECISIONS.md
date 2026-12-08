# 010 decisions — M0 (2026-12-08)

Contract: `010-ci-throughput.md`, original 9965 bytes, SHA256
`f51e0935ef0f33dff35b13da02f38f14c09bc15d4c2468e87b06e424e4989065`.
Scope/exclusions and CI01–CI20 are adopted in full. Only CI, directly related
verification orchestration/tests/docs. No business/API/auth/schema/branding edits,
PR25/009 implementation, production resources or additional agents.

Permission matrix: Actions contents read only; existing public diagnostics key;
GitHub feature branch/Draft control PR creation authorized by contract. Production
accounts/grants/schema: none. Each runner owns its Environment/Dataset/PG/realm/CA.

Baseline: a11b8f8c02fdd50be93b2b35e789a72e34faf85e. Exact original workflow,
commands and spec digests, original69 identities/network classes and API job/step
metadata are frozen in 010-BASELINE.json. PR27 run47968099580 (head dc96c2ca)
succeeded: wall 33m57s including queue; delivery 27m46s. Delivery quality 2m16s,
default downstream 4m09s, restore 56s, fresh 18m29s, retention39s. Release waited
3m07s before starting; delivery waited1m33s after release. Queue is distinct from
execution. PR25 runs are historical estimates only, never same-tree evidence.

Current capabilities: original69 is a frozen discovery migration denominator;
fixed28 + independent14 role/security acceptance remain in verify-generated.
Additional presentation, module-quality9, default qualitytasks9, stocktasks4,
strict OIDC5 and manager/negative/native categories stay separate. No query12,
noenum or subset suite exists in main; none will be invented or imported. Native
text/Orca commands are available manual checks, not present baseline CI jobs;
no new claim of execution. Every original command is mapped during M1/M2.

Design: classifier precedes explicit full/docs lanes. Only ordinary modified/added
UTF8 markdown in a finite whitelist can enter docs; deletion/rename/symlink,
unknown path/base/event/error select full or fail. PR types exclude edited;
only main push plus PR/manual. Gate compares exact inventory and requires all
active success; all inactive must be skipped and reported unexecuted.

Split delivery into independent root module quality, current supported default
shape, production restore and fresh preparation. Fresh prepare generates/tests/builds
once. A finite source bundle plus validated release/receipt crosses jobs; no state,
credentials, CA, live dataset, node_modules, log or browser profile. Consumers
recreate checkout/dependencies and use existing Environment for runtime/module,
complete verify.sh, PG, OIDC, dependencies and expected-failure retention. Hash,
source/build/mode/path inventories checked before use. Root release stays single
shared build and is distinguished from generated downstream builds.

Verification: classifier/gate/event/graph negative CLI tests, actionlint, YAML parse,
existing manager unit tests, Python orchestration tests; actual normal full GitHub
run + docs derived Draft PR + failure-control Draft PR. Final same-head normal CI,
encrypted failure hash proof via parent operator, timing/queue/cache record and
parent independent review required. Full target >=20% critical-path reduction,
20–25min reference and docs1–3min execution; measured targets, no SLA/p95.

M3 correction: the first real consumer run exposed that a bundle from the default
shallow Actions checkout does not preserve a complete ancestor graph. An original
foundation ancestor check failed; it is retained. Fresh preparation now fetches
complete Git history and refuses shallow input before publication. A real Git
shallow-bundle negative reproduces the broken ancestry (Git versions return1/128),
and the complete-history transport still passes. Validation stderr is redirected
to the existing owned private stage family before encrypted export. This changes
transport preparation, not the source/migration or permission contract.

Post-087d coverage correction: the stage shell originally read commands from stdin.
A child stdin reader could consume later commands while the stage returned0. Both
Worker and parent independently reproduced this against087d. That head's GitHub
success is preserved, but its full-coverage/performance acceptance is withdrawn.
Source-specific encrypted proofs still prove their actual cases/bytes only.

The stage now saves a600 script under its owned700 directory, executes Bash from
that file with child stdin/devnull, and retains the private output/exit status.
Regression covers stdin reader followed by a required marker, exact script hash,
private modes, failed-command propagation and non-disclosure. This applies to
all stage blocks. Independent steps outside the wrapper now require full successful
selection/index/attempt receipts for fresh runtime's contributed module, complete
verify browser inventory, and OIDC. They check Source/optional Build, every selected
case, no missing/duplicate/failed/retried cases, cleanup and exactly one complete
execution per declared suite. These guards consume the existing runner schema;
no runner/business API, fixture or permission semantics changed.

Formal review R1 (P2): the7f suite guard trusted selection/result self-report and
could accept a jointly truncated discovery denominator or altered file/title/
project with unchanged IDs. Bind the existing Playwright case-inventory through
caseResults, full selection, index references, attempt identity and raw-result
hash/identity. Reject missing/empty/duplicate inventory, partial selection, orphan/
duplicate index references, raw/structured mismatches and Source/Build/cleanup/
retry differences. This is a finite check of the existing test-e2e report contract,
not a new runner, schema, identity or classification system. Raw bytes stay private;
public evidence contains only case metadata, hashes and Source/Build references.

Formal review R2 (last automatic repair): mutually missing Dataset or SourceHash
must not compare equal as undefined. Validate the real producer identity fields
before reference equality: UUIDv4 run/attempt/Dataset, exact commit, nonempty64hex
SourceHash, clean descriptor, explicit kind and Build pair. Artifact mode needs
UUID Build+binary SHA; dev/OIDC requires the producer's explicit null/null, not
missing fields. Source descriptors contain commit/hash/dirty, not the release
manifest format. Dev fingerprints can differ from embedded fingerprints at the
same commit; preserve those Source profiles and compare each result with its own
index. Only artifact mode pins the prepared Build/hash; do not force dev cases to
use an artifact. Explicit expected anchors cannot silently disappear through
undefined/empty values. Keep R1 discovery/raw bindings and stdin isolation intact.
