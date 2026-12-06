# Explicit verification targets

`pnpm test:e2e` defaults to the **app** project only. It is not the full gate.
Choose one explicit fixture project using `STARTER_E2E_SUITE=roles pnpm test:e2e`
and `--project=roles` when calling Playwright directly. Unknown names, multiple
selections in one fixture, retired priority flags and missing IdP dependencies
fail. Retries default to zero. Each mutable suite needs its own Dataset.

The common runner accepts full immutable source commit IDs:

```bash
node scripts/test-e2e.mjs --suite app,roles,members --source FULL_40_HEX_SHA
node scripts/test-e2e.mjs --suite oidc --issuer EXACT_LOCAL_ISSUER --source FULL_40_HEX_SHA
node --test scripts/preview.test.mjs
```

It creates a new linked checkout and per-suite environment, pins its source hash,
records case inventory, rejects zero tests, runs a real browser and cleans its
owned environment in finally. Failure/retry uses a new run/attempt directory;
previous failures and raw result hashes remain available. Private fixtures and
storage states must not be published as ordinary CI evidence.

`frontend-integration` contains the existing mocked and fault injection UI cases;
its result is separate from live app/roles/members/attachments/customers/
provisioning/workorders/admin-boundary and OIDC checks. Dev-fixture results are
not embedded production acceptance. Human keyboard/assistive-technology review
is a separate result and cannot be inferred from an API test or screenshot.

The strict local TLS spike uses a real embedded artifact, private PG verify-full,
real HTTPS Keycloak with S256 Code+PKCE, and dedicated app/browser container CA
trust. Host trust, Go TLS validation and production Secure Cookie behavior stay
unchanged. Public DNS not configured is reported honestly and does not prevent
local PR verification. An HTTP development OIDC pass does not satisfy strict TLS.

The exact original case/title/source-line migration inventory is in
[the ledger](../../plans/PREVIEW-LEDGER.md). Existing unit, Go race, PG barriers,
independent generated28+14, behavioral mutants, delivery/restore, downstream,
evolution and dependency gates remain required. The manager tests join
`starter-gate`; they do not replace any of those gates.
