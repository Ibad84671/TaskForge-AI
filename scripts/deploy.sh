#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STACK="${TASKFORGE_STACK:-TaskForgeAI-dev}"
REGION="${AWS_REGION:-eu-north-1}"
ENVIRONMENT="${TASKFORGE_ENV:-dev}"
MODEL="${BEDROCK_MODEL_ID:-amazon.nova-lite-v1:0}"
cd "$ROOT"
command -v aws >/dev/null || { echo 'AWS CLI is required.'; exit 1; }
command -v sam >/dev/null || { echo 'AWS SAM CLI is required.'; exit 1; }
aws sts get-caller-identity >/dev/null || { echo 'AWS credentials are not configured.'; exit 1; }
sam validate --template-file cloudformation/template.yaml --region "$REGION"
sam build --template-file cloudformation/template.yaml --build-dir .aws-sam/build
sam deploy --template-file .aws-sam/build/template.yaml --stack-name "$STACK" --region "$REGION" --capabilities CAPABILITY_IAM CAPABILITY_NAMED_IAM --no-confirm-changeset --no-fail-on-empty-changeset --parameter-overrides Environment="$ENVIRONMENT" BedrockModelId="$MODEL"
BUCKET="$(aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue" --output text)"
API="$(aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue" --output text)"
POOL="$(aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" --query "Stacks[0].Outputs[?OutputKey=='UserPoolId'].OutputValue" --output text)"
CLIENT="$(aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" --query "Stacks[0].Outputs[?OutputKey=='UserPoolClientId'].OutputValue" --output text)"
DIST="$(aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" --query "Stacks[0].Outputs[?OutputKey=='CloudFrontDistributionId'].OutputValue" --output text)"
STAGE="$(mktemp -d)"; trap 'rm -rf "$STAGE"' EXIT
cp -R frontend/. "$STAGE/"
python3 - "$STAGE/js/config.js" "$REGION" "$POOL" "$CLIENT" "$API" <<'PY'
import pathlib,sys
p=pathlib.Path(sys.argv[1]); s=p.read_text()
for a,b in {'__AWS_REGION__':sys.argv[2],'__USER_POOL_ID__':sys.argv[3],'__USER_POOL_CLIENT_ID__':sys.argv[4],'__API_BASE_URL__':sys.argv[5]}.items(): s=s.replace(a,b)
p.write_text(s)
PY
aws s3 sync "$STAGE" "s3://$BUCKET" --delete --region "$REGION"
aws cloudfront create-invalidation --distribution-id "$DIST" --paths '/*' >/dev/null
aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" --query 'Stacks[0].Outputs' --output table
