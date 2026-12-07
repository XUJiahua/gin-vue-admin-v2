# 009 execution ledger

Status: IN PROGRESS; no overall acceptance yet.

## M0 initial checks (baseline HEAD 867f41b2029b1178b19e9296257160c415921213)

- `git rev-parse HEAD`: exit 0, exact baseline.
- `git diff --stat 867f41b2029b1178b19e9296257160c415921213..HEAD`: exit 0, empty.
- `git status --short`: exit 0, only untracked contract.
- `git branch --show-current`: exit 0, feat/starter-tunnel-module.
- `git fetch origin main`: exit 0; origin/main remains exact baseline.
- Source `git rev-parse HEAD`: exit 0, exact 405d6e542a67555f04196eacc0b1cab51480a813.
- `go version`: exit 0, default 1.25.7 (unsuitable); `node --version`: exit 0, v24.22.0.
- `df -h . /dev/shm`: exit 0, root ~9.6 GiB available; guard not modified.
- Read repository rules, required Starter docs and source OIDC/dependency docs.
- Initial permissions/catalog.go lookup failed (file absent); use actual access catalog instead.
- Contract reviewed against full task message: baseline/source/scope/32 AC/stages/resources match.
- Operator supplied dedicated resources via parent message; runtime/toolchain checks pending.

## Independent acceptance status

- TN01: NOT VERIFIED.
- TN02: NOT VERIFIED.
- TN03: NOT VERIFIED.
- TN04: NOT VERIFIED.
- TN05: NOT VERIFIED.
- TN06: NOT VERIFIED.
- TN07: NOT VERIFIED.
- TN08: NOT VERIFIED.
- TN09: NOT VERIFIED.
- TN10: NOT VERIFIED.
- TN11: NOT VERIFIED.
- TN12: NOT VERIFIED.
- TN13: NOT VERIFIED.
- TN14: NOT VERIFIED.
- TN15: NOT VERIFIED.
- TN16: NOT VERIFIED.
- TN17: NOT VERIFIED.
- TN18: NOT VERIFIED.
- TN19: NOT VERIFIED.
- TN20: NOT VERIFIED.
- TN21: NOT VERIFIED.
- TN22: NOT VERIFIED.
- TN23: NOT VERIFIED.
- TN24: NOT VERIFIED.
- TN25: NOT VERIFIED.
- TN26: NOT VERIFIED.
- TN27: NOT VERIFIED.
- TN28: NOT VERIFIED.
- TN29: NOT VERIFIED.
- TN30: NOT VERIFIED.
- TN31: NOT VERIFIED.
- TN32: NOT VERIFIED.

## Evidence rules

All entries identify tested source. Dirty protocol experiments are separate from
committed acceptance. No skipped PG, fake IdP, loopback topology, screenshot,
or previous build result substitutes for the required dedicated real tests.
No CI runs, PR, build artifacts or cleanup actions yet.
