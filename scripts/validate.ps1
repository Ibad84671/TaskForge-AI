param([string]$Region='eu-north-1')
$ErrorActionPreference='Stop'; Set-Location (Join-Path $PSScriptRoot '..')
aws cloudformation validate-template --template-body file://cloudformation/template.yaml --region $Region | Out-Null
python -m py_compile lambda/task-api/lambda_function.py
Write-Host 'TaskForge validation passed.'
