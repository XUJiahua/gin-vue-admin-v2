# Owned local preview

Preview runs the real embedded Vue/starterd release with an exclusive PostgreSQL
Dataset and the existing application roles. It never deploys or changes public DNS.
The manager requires Linux, Node24, Go1.26.10+, pnpm10.34.8, Docker, flock,
Python3 and the normal frontend/build toolchain.

Use an isolated linked Git worktree. Provision a private bounded tmpfs outside the
source tree (at most8GiB, at least5GiB initially free). An operator can mount it
with `mount -t tmpfs -o size=8G,mode=0700,uid=YOUR_UID,gid=YOUR_GID tmpfs ABSOLUTE_DIRECTORY`.
The CLI does not run privileged mounts. Set `STARTER_PREVIEW_HOME` to that directory.
Keep the registry and data if you need persistence; a tmpfs is lost on host reboot.
A future ordinary-disk quota implementation must provide the same hard space bound.

```bash
make preview ARGS='up --fixture roles-basic'
make preview ARGS='status --json'
make preview ARGS='refresh'
make preview ARGS='stop'
make preview ARGS='routes'
make preview ARGS='gc --dry-run'
# Copy both UUIDs from status. Destroy checks exact allocation and owned resource identities.
make preview ARGS='destroy --instance INSTANCE_UUID --expected-allocation ALLOCATION_UUID'
```

New `up` always requires explicit `roles-basic` or `none`. `none` installs schema
and minimum runtime grants without creating accounts or assigning permissions.
Fixture credentials are private in the Dataset's `personas.json`, never in CLI
output or the app's environment. Owner/operator credentials stay out of app.

A build uses tracked and unignored new files plus dirty changes. `.env*`, ignored
files, private key files, `.local.*` and all symlinks are excluded/refused. The
source inventory lists path/mode/size/hash and exclusions. Concurrent edits fail
snapshot creation. No dependencies/dist/embed are generated in the source worktree.
A dirty preview is never a clean-commit gate result.

`refresh` builds a candidate while the old service runs, checks the existing
Dataset, then switches the same port. It keeps accounts, data, passwords and
revocations. Migration/grants/fixture changes require a separate offline action.
Failed build/check leaves the old service serving; a failed switch may restore the
old binary only after its read-only ledger check succeeds. Stop keeps the Dataset.

`/__starter/preview` exists only when explicit preview instance UUID and valid
immutable build metadata are supplied. It returns bounded build identity, with
no secret/host path. Normal production startup leaves that endpoint absent.
Readiness validates process identity, health, database readiness, build/instance,
HTML and same-origin executable asset hashes. Public status remains
`not-configured` without a separately configured verified route. HTTP200 is not
an identity proof or a business test pass.

Keep private build/runtime logs and evidence for diagnosis. Failed attempts remain
separate. `gc --execute` only considers stopped registered allocations older than
seven days, rechecks their state under the instance lock, then uses exact ownership
cleanup. It does not scan prefixes or remove shared images/caches.
