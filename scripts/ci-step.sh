#!/usr/bin/env bash
# Only redirects stage diagnostics. Environment/Process still owns all services.
set -euo pipefail
umask 077
python3 - <<'PYFAMILY'
import os,sys
from pathlib import Path
sys.path.insert(0,'scripts')
from starter_environment import private_directory
private_directory(Path(os.environ['STARTER_PREVIEW_HOME'])/'oracles')
PYFAMILY
ci_stage_dir=$(mktemp -d "$STARTER_PREVIEW_HOME/oracles/ci-stage-XXXXXXXX")
cat > "$ci_stage_dir/stage.sh"
ci_stage_status=0
# Keep the original command file and isolate stdin from command consumers.
# ERR writes only a line number and an allowlisted executable category.
bash -eEuo pipefail -c '
  stage_failure() {
    local code=$? line=$1 kind=${2%% *}
    case "$kind" in node|python3|bash|go|corepack|pnpm|git) ;; *) kind=other ;; esac
    if [[ ! -f "$stage_directory/failure.tsv" ]]; then
      printf "%s\t%s\n" "$line" "$kind" > "$stage_directory/failure.tsv"
    fi
    return "$code"
  }
  stage_directory=$1
  trap "stage_failure \"\$LINENO\" \"\$BASH_COMMAND\"" ERR
  source "$stage_directory/stage.sh"
' ci-stage "$ci_stage_dir" </dev/null > "$ci_stage_dir/stage.log" 2>&1 || ci_stage_status=$?
# Summary failures must never mask the original command failure.
python3 scripts/ci-stage-summary.py "$ci_stage_dir" "$ci_stage_status" || printf 'CI summary unavailable; stage exit=%s; raw diagnostics remain runner-local.\n' "$ci_stage_status"
exit "$ci_stage_status"
