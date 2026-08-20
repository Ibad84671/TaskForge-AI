param([string]$StackName = 'TaskForgeAI-dev',[string]$Region = 'eu-north-1',[ValidateSet('dev','test','prod')][string]$Environment = 'dev',[string]$BedrockModelId = 'amazon.nova-lite-v1:0')
$ErrorActionPreference='Stop'; Set-Location (Join-Path $PSScriptRoot '..')
aws sts get-caller-identity | Out-Null
sam validate --template-file cloudformation/template.yaml --region $Region
sam build --template-file cloudformation/template.yaml --build-dir .aws-sam/build
sam deploy --template-file .aws-sam/build/template.yaml --stack-name $StackName --region $Region --capabilities CAPABILITY_IAM CAPABILITY_NAMED_IAM --no-confirm-changeset --no-fail-on-empty-changeset --parameter-overrides "Environment=$Environment" "BedrockModelId=$BedrockModelId"
$bucket=(aws cloudformation describe-stacks --stack-name $StackName --region $Region --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue" --output text)
$api=(aws cloudformation describe-stacks --stack-name $StackName --region $Region --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue" --output text)
$pool=(aws cloudformation describe-stacks --stack-name $StackName --region $Region --query "Stacks[0].Outputs[?OutputKey=='UserPoolId'].OutputValue" --output text)
$client=(aws cloudformation describe-stacks --stack-name $StackName --region $Region --query "Stacks[0].Outputs[?OutputKey=='UserPoolClientId'].OutputValue" --output text)
$dist=(aws cloudformation describe-stacks --stack-name $StackName --region $Region --query "Stacks[0].Outputs[?OutputKey=='CloudFrontDistributionId'].OutputValue" --output text)
$temp=Join-Path $env:TEMP "taskforge-$([guid]::NewGuid())"; Copy-Item frontend $temp -Recurse
$config=Join-Path $temp 'js/config.js'; $text=Get-Content $config -Raw; $text=$text.Replace('__AWS_REGION__',$Region).Replace('__USER_POOL_ID__',$pool).Replace('__USER_POOL_CLIENT_ID__',$client).Replace('__API_BASE_URL__',$api); Set-Content -Path $config -Value $text -NoNewline
aws s3 sync $temp "s3://$bucket" --delete --region $Region
aws cloudfront create-invalidation --distribution-id $dist --paths '/*' | Out-Null
Remove-Item $temp -Recurse -Force
aws cloudformation describe-stacks --stack-name $StackName --region $Region --query 'Stacks[0].Outputs' --output table
