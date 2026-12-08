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
bash -euo pipefail "$ci_stage_dir/stage.sh" </dev/null > "$ci_stage_dir/stage.log" 2>&1 || ci_stage_status=$?
printf 'CI stage exit=%s; private diagnostics retained for encrypted export.\n' "$ci_stage_status"
exit "$ci_stage_status"
