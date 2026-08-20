#!/usr/bin/env bash
set -euo pipefail
STACK="${1:-TaskForgeAI-dev}"; REGION="${AWS_REGION:-eu-north-1}"
echo "Deleting $STACK in $REGION"; read -r -p 'Type DELETE to continue: ' CONFIRM
[[ "$CONFIRM" == "DELETE" ]] || { echo 'Cancelled.'; exit 1; }
aws cloudformation delete-stack --stack-name "$STACK" --region "$REGION"
aws cloudformation wait stack-delete-complete --stack-name "$STACK" --region "$REGION"
echo 'Stack deleted.'
