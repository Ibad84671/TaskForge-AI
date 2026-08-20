#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; cd "$ROOT"
aws cloudformation validate-template --template-body file://cloudformation/template.yaml >/dev/null
python3 -m py_compile lambda/task-api/lambda_function.py
printf 'TaskForge validation passed.\n'
